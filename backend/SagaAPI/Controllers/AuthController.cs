using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.Autenticacion;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Route("auth")]
public class AuthController(BaseDatosAuth dbAuth, EmisorTokens tokens) : ControladorAutenticado(dbAuth)
{
    // POST /auth/register
    // Registra la cuenta y responde con la sesión ya iniciada, igual que el login.
    [HttpPost("register")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        // Lo que depende del rol no se puede expresar con anotaciones
        if (request.Rol == Rol.Proveedor && string.IsNullOrWhiteSpace(request.NombreEmprendimiento))
            return BadRequest("El nombre del emprendimiento es requerido.");

        if (request.Rol == Rol.Admin && request.Comunidad is null)
            return BadRequest("Un administrador debe registrar su comunidad.");

        var (estado, usuario) = await DbAuth.RegistrarAsync(request);

        if (estado == ResultadoRegistro.EmailEnUso)
            return Conflict("Ya existe una cuenta con ese correo.");

        return Ok(CrearSesion(usuario!));
    }


    // POST /auth/login
    [HttpPost("login")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var usuario = await DbAuth.VerificarCredencialesAsync(request.Email, request.Password);

        // El mismo mensaje para un correo que no existe y para una contraseña que no coincide
        if (usuario is null)
            return Unauthorized("Correo o contraseña incorrectos.");

        return Ok(CrearSesion(usuario));
    }


    // GET /auth/me
    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType(typeof(MeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Me()
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return Ok(MeResponse.Desde(usuario!));
    }


    // PUT /auth/me
    // Responde el perfil completo, con la misma forma que GET /auth/me, para que el
    // cliente reemplace su copia sin otra lectura.
    [Authorize]
    [HttpPut("me")]
    [ProducesResponseType(typeof(MeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ActualizarPerfil(ActualizarPerfilRequest request)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return Ok(MeResponse.Desde(await DbAuth.ActualizarPerfilAsync(usuario!, request)));
    }


    // Emite el token y arma la respuesta de sesión
    private LoginResponse CrearSesion(Usuario usuario)
    {
        var (token, expiraAt) = tokens.Emitir(usuario);

        return new LoginResponse
        {
            AccessToken = token,
            ExpiraAt    = expiraAt,
            Usuario     = MeResponse.Desde(usuario),
        };
    }
}
