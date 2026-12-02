using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Route("actividades")]
public class ActividadesController(BaseDatosAuth dbAuth, BaseDatosCatalogo db) : ControladorAutenticado(dbAuth)
{
    // GET /actividades
    // Listado público. Solo actividades aprobadas, sea quien sea el que pregunta.
    [HttpGet]
    [ProducesResponseType(typeof(List<Actividad>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar()
    {
        return Ok(await db.ListarActividadesAprobadasAsync());
    }


    // GET /actividades/mias
    // Las actividades del proveedor, en cualquier estado.
    [Authorize]
    [HttpGet("mias")]
    [ProducesResponseType(typeof(List<Actividad>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Mias()
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        return Ok(await db.ListarActividadesDeProveedorAsync(usuario!.Id));
    }


    // POST /actividades
    // La actividad nace en 'esperando_aprobacion', en la comunidad donde el proveedor
    // está afiliado. Sin afiliación aprobada responde 409.
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(Actividad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Crear(DatosActividadRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        var (estado, actividad) = await db.CrearActividadAsync(usuario!.Id, request);

        if (estado == ResultadoActividad.SinAfiliacion)
            return Conflict("Necesitas una afiliación aprobada para publicar actividades.");

        return Ok(actividad);
    }


    // PUT /actividades/{id}
    // Cualquier edición devuelve la actividad a 'esperando_aprobacion'.
    [Authorize]
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(Actividad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Actualizar(Guid id, DatosActividadRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        var actividad = await db.ActualizarActividadAsync(id, usuario!.Id, request);
        return actividad is null ? NotFound("Actividad no encontrada.") : Ok(actividad);
    }


    // DELETE /actividades/{id}
    [Authorize]
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Eliminar(Guid id)
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        return await db.EliminarActividadAsync(id, usuario!.Id) ? Ok() : NotFound("Actividad no encontrada.");
    }


    // PUT /actividades/{id}/resolucion
    // Aprueba o rechaza una actividad. Solo el administrador de su comunidad.
    [Authorize]
    [HttpPut("{id:guid}/resolucion")]
    [ProducesResponseType(typeof(Actividad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Resolver(Guid id, ResolverActividadRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        if (request.Estado == EstadoActividad.EsperandoAprobacion)
            return BadRequest("El estado debe ser 'aprobada' o 'rechazada'.");

        var actividad = await db.ResolverActividadAsync(id, usuario!.Id, request.Estado!.Value, request.NotaRevision);
        return actividad is null ? NotFound("Actividad no encontrada.") : Ok(actividad);
    }
}
