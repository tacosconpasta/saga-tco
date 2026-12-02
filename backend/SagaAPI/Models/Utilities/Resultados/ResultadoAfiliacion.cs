namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de solicitar una afiliación.</summary>
public enum ResultadoSolicitud
{
    /// <summary>La solicitud quedó en 'pendiente'.</summary>
    Exitosa,

    /// <summary>No existe una comunidad con ese id.</summary>
    ComunidadNoEncontrada,

    /// <summary>El proveedor ya tiene una solicitud pendiente.</summary>
    YaPendiente,

    /// <summary>El proveedor ya pertenece a una comunidad.</summary>
    YaAfiliado,
}


/// <summary>Desenlace de aprobar o rechazar una afiliación.</summary>
public enum ResultadoResolucion
{
    /// <summary>La afiliación cambió de estado.</summary>
    Exitosa,

    /// <summary>No existe, o pertenece a una comunidad que quien pide no administra.</summary>
    NoEncontrada,

    /// <summary>Ya había sido aprobada o rechazada.</summary>
    YaResuelta,
}
