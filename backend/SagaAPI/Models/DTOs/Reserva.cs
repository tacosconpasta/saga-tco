namespace SagaAPI.Models.DTOs;

public enum EstadoReserva
{
    Confirmada,
    Cancelada,
    Completada
}

public class Reserva
{
    public Guid Id { get; set; }
    public Guid TuristaId { get; set; }
    public Guid PaqueteId { get; set; }
    public Guid ComunidadId { get; set; }
    public DateOnly Fecha { get; set; }
    public int Personas { get; set; }
    public EstadoReserva Estado { get; set; }
    public float MontoTotal { get; set; }
    public string NombreContacto { get; set; } = string.Empty;
    public string TelefonoContacto { get; set; } = string.Empty;
    public string? Notas { get; set; }
    public string? TituloCancelacion { get; set; }
    public string? MotivoCancelacion { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? CanceladaAt { get; set; }
}
