using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Route("paquetes")]
public class PaquetesController(BaseDatosAuth dbAuth, BaseDatosCatalogo db) : ControladorAutenticado(dbAuth)
{
    // GET /paquetes
    // Listado público de los paquetes en oferta.
    [HttpGet]
    [ProducesResponseType(typeof(List<PaqueteResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar()
    {
        return Ok(await db.ListarPaquetesAsync());
    }


    // GET /paquetes/{id}
    // Devuelve también un paquete retirado, con activo en false, para que una reserva
    // anterior al retiro pueda mostrar qué se reservó.
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(PaqueteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(Guid id)
    {
        var paquete = await db.ObtenerPaqueteAsync(id);
        return paquete is null ? NotFound("Paquete no encontrado.") : Ok(paquete);
    }


    // GET /paquetes/{id}/disponibilidad?fecha=2026-12-07
    // Cupo que queda en una fecha. La fecha llega como texto y se interpreta a mano
    // para responder un 400 legible si no tiene el formato yyyy-MM-dd.
    [HttpGet("{id:guid}/disponibilidad")]
    [ProducesResponseType(typeof(DisponibilidadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Disponibilidad(Guid id, [FromQuery] string? fecha)
    {
        if (!DateOnly.TryParseExact(fecha, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dia))
            return BadRequest("La fecha es requerida, con formato yyyy-MM-dd.");

        var disponibilidad = await db.ObtenerDisponibilidadAsync(id, dia);
        return disponibilidad is null ? NotFound("Paquete no encontrado.") : Ok(disponibilidad);
    }


    // POST /paquetes
    // El paquete se crea en la comunidad del administrador.
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(PaqueteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Crear(DatosPaqueteRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var (estado, paquete) = await db.CrearPaqueteAsync(usuario!.Id, request);
        return Responder(estado, paquete);
    }


    // PUT /paquetes/{id}
    // El cuerpo es el estado completo del paquete: sus actividades y sus fechas se
    // reemplazan por las recibidas.
    [Authorize]
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(PaqueteResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Actualizar(Guid id, DatosPaqueteRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var (estado, paquete) = await db.ActualizarPaqueteAsync(id, usuario!.Id, request);
        return Responder(estado, paquete);
    }


    // DELETE /paquetes/{id}
    // Retira el paquete de la oferta. Las reservas que ya tiene no se tocan.
    [Authorize]
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Retirar(Guid id)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        return await db.RetirarPaqueteAsync(id, usuario!.Id) ? Ok() : NotFound("Paquete no encontrado.");
    }


    // Traduce el desenlace de guardar un paquete a su respuesta HTTP
    private IActionResult Responder(ResultadoPaquete estado, PaqueteResponse? paquete) => estado switch
    {
        ResultadoPaquete.Exitoso              => Ok(paquete),
        ResultadoPaquete.NoEncontrado         => NotFound("Paquete no encontrado."),
        ResultadoPaquete.SinComunidad         => Conflict("Crea tu comunidad antes de publicar paquetes."),
        ResultadoPaquete.CupoExcedido         => BadRequest("El cupo no puede superar el cupo máximo de la comunidad."),
        ResultadoPaquete.ActividadesInvalidas => BadRequest("Las actividades deben ser de tu comunidad y estar aprobadas."),
        _                                     => Problem("No se pudo guardar el paquete."),
    };
}
