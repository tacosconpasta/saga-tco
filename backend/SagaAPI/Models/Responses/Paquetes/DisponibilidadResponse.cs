namespace SagaAPI.Models.Responses;

/// <summary>
/// Cupo de un paquete en una fecha. Reservado suma las personas de las reservas
/// confirmadas; una reserva cancelada libera su cupo.
/// </summary>
public class DisponibilidadResponse
{
    public DateOnly Fecha { get; set; }
    public int Cupo { get; set; }
    public int Reservado { get; set; }

    /// <summary>Cupo menos Reservado, nunca negativo.</summary>
    public int Disponible { get; set; }
}
