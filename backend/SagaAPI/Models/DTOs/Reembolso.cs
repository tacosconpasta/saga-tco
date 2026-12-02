namespace SagaAPI.Models.DTOs;

public enum EstadoReembolso
{
    Emitido
}

public class Reembolso
{
    public Guid Id { get; set; }
    public Guid PagoId { get; set; }
    public Guid ReservaId { get; set; }
    public float Monto { get; set; }
    public EstadoReembolso Estado { get; set; }
    public string Motivo { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
