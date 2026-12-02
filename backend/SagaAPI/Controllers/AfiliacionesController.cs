using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Authorize]
[Route("afiliaciones")]
public class AfiliacionesController(BaseDatosAuth dbAuth, BaseDatosComunidades db) : ControladorAutenticado(dbAuth)
{
    // GET /afiliaciones/mias
    // Todas las afiliaciones del proveedor, incluidas las rechazadas.
    [HttpGet("mias")]
    [ProducesResponseType(typeof(List<Afiliacion>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Mias()
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        return Ok(await db.ListarAfiliacionesDeProveedorAsync(usuario!.Id));
    }


    // POST /afiliaciones
    // Un proveedor tiene a lo sumo una afiliación pendiente o aprobada: con una viva,
    // otra solicitud responde 409.
    [HttpPost]
    [ProducesResponseType(typeof(Afiliacion), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Solicitar(SolicitarAfiliacionRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        var (estado, afiliacion) = await db.SolicitarAfiliacionAsync(usuario!, request.ComunidadId!.Value, request.Mensaje);

        return estado switch
        {
            ResultadoSolicitud.Exitosa     => Ok(afiliacion),
            ResultadoSolicitud.YaPendiente => Conflict("Ya tienes una solicitud pendiente."),
            ResultadoSolicitud.YaAfiliado  => Conflict("Ya perteneces a una comunidad. Sal de ella antes de solicitar otra."),
            _                              => NotFound("Comunidad no encontrada."),
        };
    }


    // PUT /afiliaciones/{id}/resolucion
    // Aprueba o rechaza una solicitud pendiente. Solo el administrador de la comunidad
    // que la recibió; una ya resuelta responde 409.
    [HttpPut("{id:guid}/resolucion")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Resolver(Guid id, ResolverAfiliacionRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        if (request.Estado == EstadoAfiliacion.Pendiente)
            return BadRequest("El estado debe ser 'aprobada' o 'rechazada'.");

        return await db.ResolverAfiliacionAsync(id, usuario!.Id, request.Estado!.Value) switch
        {
            ResultadoResolucion.Exitosa    => Ok(),
            ResultadoResolucion.YaResuelta => Conflict("La solicitud ya fue resuelta."),
            _                              => NotFound("Solicitud no encontrada."),
        };
    }


    // DELETE /afiliaciones/{id}
    // El proveedor retira su solicitud o sale de su comunidad.
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Abandonar(Guid id)
    {
        var (usuario, error) = await RequiereRol(Rol.Proveedor);
        if (error is not null) return error;

        return await db.AbandonarAfiliacionAsync(id, usuario!.Id) ? Ok() : NotFound("Afiliación no encontrada.");
    }
}
