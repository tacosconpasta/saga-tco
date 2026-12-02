using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

// Toda ruta exige sesión. Una reserva la ven el turista que la hizo y el
// administrador de su comunidad; para cualquier otro responde 404, no 403.
[ApiController]
[Authorize]
[Route("reservas")]
public class ReservasController(BaseDatosAuth dbAuth, BaseDatosReservas db) : ControladorAutenticado(dbAuth)
{
    // GET /reservas/mias
    [HttpGet("mias")]
    [ProducesResponseType(typeof(List<Reserva>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Mias()
    {
        var (usuario, error) = await RequiereRol(Rol.Turista);
        if (error is not null) return error;

        return Ok(await db.ListarDeTuristaAsync(usuario!.Id));
    }


    // GET /reservas/agenda
    // Días ocupados del calendario: los de la comunidad para un administrador, y los
    // de los paquetes que incluyen sus actividades para un proveedor.
    [HttpGet("agenda")]
    [ProducesResponseType(typeof(List<EventoAgendaResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Agenda()
    {
        var (usuario, error) = await RequiereRol(Rol.Admin, Rol.Proveedor);
        if (error is not null) return error;

        return Ok(await db.ObtenerAgendaAsync(usuario!));
    }


    // GET /reservas/{id}
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(Reserva), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var reserva = await db.ObtenerAsync(id, usuario!.Id);
        return reserva is null ? NotFound("Reserva no encontrada.") : Ok(reserva);
    }


    // GET /reservas/{id}/pago
    [HttpGet("{id:guid}/pago")]
    [ProducesResponseType(typeof(Pago), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ObtenerPago(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var pago = await db.ObtenerPagoAsync(id, usuario!.Id);
        return pago is null ? NotFound("Pago no encontrado.") : Ok(pago);
    }


    // GET /reservas/{id}/reembolso
    // 404 mientras la reserva no haya sido cancelada.
    [HttpGet("{id:guid}/reembolso")]
    [ProducesResponseType(typeof(Reembolso), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ObtenerReembolso(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var reembolso = await db.ObtenerReembolsoAsync(id, usuario!.Id);
        return reembolso is null ? NotFound("Reembolso no encontrado.") : Ok(reembolso);
    }


    // POST /reservas
    // Cobra en la pasarela de pagos y crea la reserva confirmada con su pago. El total
    // y el cargo los calcula el servidor. Sin cupo suficiente responde 409 con los
    // cupos que quedan; si la pasarela rechaza el cobro responde 402 con el motivo y
    // no crea nada.
    [HttpPost]
    [ProducesResponseType(typeof(Reserva), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status402PaymentRequired)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Crear(CrearReservaRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Turista);
        if (error is not null) return error;

        var (estado, reserva, disponible, motivoRechazo) = await db.CrearAsync(usuario!, request);

        return estado switch
        {
            ResultadoReserva.Exitosa              => Ok(reserva),
            ResultadoReserva.PaqueteNoEncontrado  => NotFound("Paquete no encontrado."),
            ResultadoReserva.FechaNoDisponible    => BadRequest("El paquete no se ofrece en esa fecha."),
            ResultadoReserva.ModalidadNoPermitida => BadRequest("La comunidad no acepta abono anticipado."),
            ResultadoReserva.SinCupo              => Conflict(disponible > 0
                ? $"No hay cupo suficiente en esa fecha. Quedan {disponible} cupos."
                : "No hay cupos disponibles en esa fecha."),
            ResultadoReserva.PagoRechazado        => StatusCode(StatusCodes.Status402PaymentRequired,
                $"El pago fue rechazado: {motivoRechazo}"),
            _                                     => Problem("No se pudo crear la reserva."),
        };
    }


    // POST /reservas/{id}/cancelacion
    // Cancela una reserva confirmada, emite el reembolso y avisa al turista. Solo el
    // administrador de la comunidad; una reserva que no está confirmada responde 409.
    [HttpPost("{id:guid}/cancelacion")]
    [ProducesResponseType(typeof(Reserva), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancelar(Guid id, CancelarReservaRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var titulo = request.Titulo.Trim();
        var motivo = request.Motivo.Trim();
        if (titulo.Length == 0 || motivo.Length == 0)
            return BadRequest("Título y motivo son obligatorios.");

        return await db.CancelarAsync(id, usuario!.Id, titulo, motivo) switch
        {
            ResultadoCancelacion.Exitosa      => Ok(await db.ObtenerAsync(id, usuario.Id)),
            ResultadoCancelacion.NoCancelable => Conflict("La reserva no está confirmada y no se puede cancelar."),
            _                                 => NotFound("Reserva no encontrada."),
        };
    }


    // GET /reservas/{id}/mensajes
    [HttpGet("{id:guid}/mensajes")]
    [ProducesResponseType(typeof(List<Mensaje>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mensajes(Guid id)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var mensajes = await db.ListarMensajesAsync(id, usuario!.Id);
        return mensajes is null ? NotFound("Reserva no encontrada.") : Ok(mensajes);
    }


    // POST /reservas/{id}/mensajes
    // Agrega un mensaje al hilo y notifica a la contraparte.
    [HttpPost("{id:guid}/mensajes")]
    [ProducesResponseType(typeof(Mensaje), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EnviarMensaje(Guid id, EnviarMensajeRequest request)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        var cuerpo = request.Cuerpo.Trim();
        if (cuerpo.Length == 0)
            return BadRequest("El mensaje no puede estar vacío.");

        var mensaje = await db.EnviarMensajeAsync(id, usuario!, cuerpo);
        return mensaje is null ? NotFound("Reserva no encontrada.") : Ok(mensaje);
    }
}
