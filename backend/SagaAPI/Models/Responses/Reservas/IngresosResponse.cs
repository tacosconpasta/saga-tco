namespace SagaAPI.Models.Responses;

/// <summary>
/// Suma de los pagos en estado 'completado' de las reservas de una comunidad. Un pago
/// reembolsado deja de contar.
/// </summary>
public class IngresosResponse
{
    public float Total { get; set; }
}
