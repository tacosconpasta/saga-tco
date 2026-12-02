namespace SagaAPI.Models.DTOs;

public enum EstadoAfiliacion
{
    Pendiente,
    Aprobada,
    Rechazada
}

public class Afiliacion
{
    public Guid Id { get; set; }
    public Guid ProveedorId { get; set; }
    public Guid ComunidadId { get; set; }
    public EstadoAfiliacion Estado { get; set; }
    public string? Mensaje { get; set; }
    public DateTime SolicitadaAt { get; set; }
    public DateTime? ResueltaAt { get; set; }
}
