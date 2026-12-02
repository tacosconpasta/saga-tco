using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SagaAPI.Libraries.BasesDeDatos;

namespace SagaAPI.Controllers;

[ApiController]
[Route("comunidades")]
public class ComunidadesController(
    BaseDatosAuth dbAuth, BaseDatosComunidades db, BaseDatosCatalogo dbCatalogo, BaseDatosReservas dbReservas)
    : ControladorAutenticado(dbAuth)
{
    // GET /comunidades
    // Listado público: lo usan la portada, los turistas y los proveedores que buscan
    // a cuál afiliarse.
    [HttpGet]
    [ProducesResponseType(typeof(List<Comunidad>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar()
    {
        return Ok(await db.ListarAsync());
    }


    // GET /comunidades/mia
    // La comunidad que gestiona el administrador. 404 si todavía no creó ninguna.
    [Authorize]
    [HttpGet("mia")]
    [ProducesResponseType(typeof(Comunidad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mia()
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var comunidad = await db.ObtenerPorAdminAsync(usuario!.Id);
        return comunidad is null ? NotFound("Aún no tienes comunidad.") : Ok(comunidad);
    }


    // GET /comunidades/{id}
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(Comunidad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(Guid id)
    {
        var comunidad = await db.ObtenerAsync(id);
        return comunidad is null ? NotFound("Comunidad no encontrada.") : Ok(comunidad);
    }


    // POST /comunidades
    // Un administrador gestiona una sola comunidad: la segunda responde 409.
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(Comunidad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Crear(DatosComunidadRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var (estado, comunidad) = await db.CrearAsync(usuario!.Id, request);

        if (estado == ResultadoComunidad.YaTieneComunidad)
            return Conflict("Ya gestionas una comunidad.");

        return Ok(comunidad);
    }


    // PUT /comunidades/{id}
    // Una comunidad ajena responde 404, igual que una inexistente.
    [Authorize]
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(Comunidad), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Actualizar(Guid id, DatosComunidadRequest request)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        var comunidad = await db.ActualizarAsync(id, usuario!.Id, request);
        return comunidad is null ? NotFound("Comunidad no encontrada.") : Ok(comunidad);
    }


    // DELETE /comunidades/{id}
    // Una comunidad con reservas responde 409: las reservas la referencian y dejarían
    // de decir a dónde fueron.
    [Authorize]
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Eliminar(Guid id)
    {
        var (usuario, error) = await RequiereRol(Rol.Admin);
        if (error is not null) return error;

        return await db.EliminarAsync(id, usuario!.Id) switch
        {
            ResultadoBaja.Exitosa => Ok(),
            ResultadoBaja.EnUso   => Conflict("La comunidad tiene reservas asociadas y no se puede eliminar."),
            _                     => NotFound("Comunidad no encontrada."),
        };
    }


    // GET /comunidades/{id}/afiliaciones
    // Solicitudes recibidas por la comunidad. Solo para su administrador.
    [Authorize]
    [HttpGet("{id:guid}/afiliaciones")]
    [ProducesResponseType(typeof(List<Afiliacion>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Afiliaciones(Guid id)
    {
        var error = await RequiereAdminDe(id);
        if (error is not null) return error;

        return Ok(await db.ListarAfiliacionesDeComunidadAsync(id));
    }


    // GET /comunidades/{id}/actividades
    // Pública, con sesión opcional: el administrador de la comunidad recibe las
    // actividades en cualquier estado; el resto, solo las aprobadas.
    [HttpGet("{id:guid}/actividades")]
    [ProducesResponseType(typeof(List<Actividad>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Actividades(Guid id)
    {
        var usuario = await ObtenerUsuarioOpcional();
        bool esSuAdmin = usuario is not null && await db.EsAdminDeAsync(id, usuario.Id);

        return Ok(await dbCatalogo.ListarActividadesDeComunidadAsync(id, soloAprobadas: !esSuAdmin));
    }


    // GET /comunidades/{id}/paquetes
    [HttpGet("{id:guid}/paquetes")]
    [ProducesResponseType(typeof(List<PaqueteResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Paquetes(Guid id)
    {
        return Ok(await dbCatalogo.ListarPaquetesDeComunidadAsync(id));
    }


    // GET /comunidades/{id}/reservas
    // Reservas de la comunidad, con los datos de contacto. Solo para su administrador.
    [Authorize]
    [HttpGet("{id:guid}/reservas")]
    [ProducesResponseType(typeof(List<Reserva>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reservas(Guid id)
    {
        var error = await RequiereAdminDe(id);
        if (error is not null) return error;

        return Ok(await dbReservas.ListarDeComunidadAsync(id));
    }


    // GET /comunidades/{id}/ingresos
    [Authorize]
    [HttpGet("{id:guid}/ingresos")]
    [ProducesResponseType(typeof(IngresosResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ingresos(Guid id)
    {
        var error = await RequiereAdminDe(id);
        if (error is not null) return error;

        return Ok(await dbReservas.ObtenerIngresosAsync(id));
    }


    // Exige que quien pide administre la comunidad. Una comunidad ajena responde 404,
    // igual que una inexistente
    private async Task<IActionResult?> RequiereAdminDe(Guid comunidadId)
    {
        var (usuario, error) = await RequiereRol();
        if (error is not null) return error;

        return await db.EsAdminDeAsync(comunidadId, usuario!.Id) ? null : NotFound("Comunidad no encontrada.");
    }
}
