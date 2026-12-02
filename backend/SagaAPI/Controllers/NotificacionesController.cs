using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Authorize]
[Route("notificaciones")]
public class NotificacionesController(BaseDatosAuth dbAuth, BaseDatosNotificaciones db) : ControladorAutenticado(dbAuth)
{
    // GET /notificaciones
    // Las notificaciones de quien pregunta, de la más reciente a la más antigua.
    [HttpGet]
    [ProducesResponseType(typeof(List<Notificacion>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Listar()
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return Ok(await db.ListarAsync(usuario!.Id));
    }


    // PUT /notificaciones/leidas
    // Marca como leídas todas las pendientes.
    [HttpPut("leidas")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> MarcarTodas()
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        await db.MarcarTodasLeidasAsync(usuario!.Id);
        return Ok();
    }


    // PUT /notificaciones/{id}/leida
    // Una notificación ajena responde 404, igual que una inexistente.
    [HttpPut("{id:guid}/leida")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarcarLeida(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return await db.MarcarLeidaAsync(id, usuario!.Id) ? Ok() : NotFound("Notificación no encontrada.");
    }
}
