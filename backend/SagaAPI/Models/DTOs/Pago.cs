namespace SagaAPI.Models.DTOs;

public enum EstadoPago
{
    Procesando,
    Completado,
    Reembolsado
}

public enum TipoPago
{
    Completo,
    Anticipado
}

public class Pago
{
    public Guid Id { get; set; }
    public Guid ReservaId { get; set; }
    public float Monto { get; set; }
    public string Metodo { get; set; } = string.Empty;
    public EstadoPago Estado { get; set; }
    public TipoPago Tipo { get; set; }
    public DateTime CreatedAt { get; set; }
}
