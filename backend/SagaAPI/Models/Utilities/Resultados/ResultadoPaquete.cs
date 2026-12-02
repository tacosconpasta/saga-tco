namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de crear o editar un paquete.</summary>
public enum ResultadoPaquete
{
    /// <summary>El paquete quedó guardado.</summary>
    Exitoso,

    /// <summary>El administrador no tiene comunidad en la que publicar.</summary>
    SinComunidad,

    /// <summary>El paquete no existe, está retirado o es de otra comunidad.</summary>
    NoEncontrado,

    /// <summary>El cupo supera el cupo máximo de la comunidad.</summary>
    CupoExcedido,

    /// <summary>
    /// Alguna actividad no es de la comunidad, o no está aprobada y el paquete no la
    /// tenía ya.
    /// </summary>
    ActividadesInvalidas,
}
