using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Authorize]
[Route("usuarios")]
public class UsuariosController(BaseDatosAuth dbAuth) : ControladorAutenticado(dbAuth)
{
    // GET /usuarios
    // Directorio de quien pregunta: los usuarios con los que tiene relación. No es un
    // listado de todos los usuarios del sistema.
    [HttpGet]
    [ProducesResponseType(typeof(List<UsuarioPublicoResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Directorio()
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return Ok(await DbAuth.ObtenerDirectorioAsync(usuario!));
    }


    // GET /usuarios/{id}
    // Un usuario fuera del directorio responde 404, igual que uno que no existe.
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(UsuarioPublicoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var encontrado = (await DbAuth.ObtenerDirectorioAsync(usuario!)).FirstOrDefault(u => u.Id == id);
        return encontrado is null ? NotFound("Usuario no encontrado.") : Ok(encontrado);
    }
}
