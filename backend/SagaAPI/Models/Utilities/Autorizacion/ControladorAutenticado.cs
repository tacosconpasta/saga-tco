using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Models.Utilities;

/// <summary>
/// Base de los controladores que necesitan saber quién hace la petición.
///
/// Resuelve el JWT contra la tabla usuarios en un único punto, de modo que
/// usuarios.activo y el rol se comprueben igual en todos los módulos. El rol que
/// cuenta es el de la base, no el que viaja en el token: un token emitido antes de un
/// cambio en la fila no conserva permisos que la fila ya no da.
/// </summary>
/// <param name="dbAuth">Acceso a la tabla usuarios, contra la que se resuelve el token.</param>
public abstract class ControladorAutenticado(BaseDatosAuth dbAuth) : ControllerBase
{
    /// <summary>Acceso a usuarios, para los controladores cuyo módulo es el propio Auth.</summary>
    protected BaseDatosAuth DbAuth => dbAuth;


    /// <summary>
    /// Exige una sesión válida y, si se indican roles, que el usuario tenga uno de ellos.
    /// </summary>
    /// <param name="roles">Roles admitidos. Vacío admite a cualquier usuario con sesión.</param>
    /// <returns>
    /// El usuario y un error null si la comprobación pasa; un usuario null y el
    /// IActionResult de error (401 o 403) si falla.
    /// </returns>
    protected async Task<(Usuario? usuario, IActionResult? error)> RequiereRol(params Rol[] roles)
    {
        var usuario = await ObtenerUsuarioAutenticado();
        if (usuario is null)
            return (null, Unauthorized("No se pudo identificar al usuario del token."));

        if (roles.Length > 0 && !roles.Contains(usuario.Rol))
            return (null, StatusCode(StatusCodes.Status403Forbidden, "Tu tipo de cuenta no puede realizar esta acción."));

        return (usuario, null);
    }


    /// <summary>
    /// Resuelve el usuario del token en las rutas donde la sesión es opcional, como la
    /// lectura del catálogo. Sin token no se consulta la base de datos.
    /// </summary>
    /// <returns>El usuario activo del token, o null si la petición es anónima o el usuario no sirve.</returns>
    protected async Task<Usuario?> ObtenerUsuarioOpcional()
    {
        if (User.Identity?.IsAuthenticated != true) return null;
        return await ObtenerUsuarioAutenticado();
    }


    /// <summary>
    /// Extrae el id del usuario del JWT (claim "sub") y lo resuelve contra la base de datos.
    ///
    /// La comprobación de "activo" vive aquí y no en cada llamador porque este es el
    /// único punto por el que un controlador averigua quién hace la petición.
    /// </summary>
    /// <returns>
    /// El usuario, o null si el claim está ausente, el usuario no existe, o el usuario
    /// está dado de baja.
    /// </returns>
    protected async Task<Usuario?> ObtenerUsuarioAutenticado()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (sub is null || !Guid.TryParse(sub, out var usuarioId)) return null;

        var usuario = await dbAuth.ObtenerUsuarioPorIdAsync(usuarioId);
        return usuario is { Activo: true } ? usuario : null;
    }
}
