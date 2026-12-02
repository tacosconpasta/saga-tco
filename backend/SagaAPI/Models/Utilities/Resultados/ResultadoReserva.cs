namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de crear una reserva con su pago.</summary>
public enum ResultadoReserva
{
    /// <summary>La reserva quedó confirmada y el pago registrado.</summary>
    Exitosa,

    /// <summary>El paquete no existe o está retirado.</summary>
    PaqueteNoEncontrado,

    /// <summary>El paquete no se ofrece en esa fecha.</summary>
    FechaNoDisponible,

    /// <summary>Las personas pedidas no caben en el cupo que queda en esa fecha.</summary>
    SinCupo,

    /// <summary>Se pidió abono anticipado y la comunidad solo acepta pago completo.</summary>
    ModalidadNoPermitida,

    /// <summary>La pasarela de pagos rechazó el cobro; la reserva no se creó.</summary>
    PagoRechazado,
}


/// <summary>Desenlace de cancelar una reserva.</summary>
public enum ResultadoCancelacion
{
    /// <summary>La reserva quedó cancelada y el reembolso emitido.</summary>
    Exitosa,

    /// <summary>No existe, o es de una comunidad que quien pide no administra.</summary>
    NoEncontrada,

    /// <summary>La reserva no está en 'confirmada', así que no hay nada que cancelar.</summary>
    NoCancelable,
}
