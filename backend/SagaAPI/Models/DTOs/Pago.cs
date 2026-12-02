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

public enum MarcaTarjeta
{
    Visa,
    Mastercard,
    Amex,
    Otra
}

public class Pago
{
    public Guid Id { get; set; }
    public Guid ReservaId { get; set; }
    public float Monto { get; set; }
    public string Moneda { get; set; } = string.Empty;
    public string Metodo { get; set; } = string.Empty;
    public EstadoPago Estado { get; set; }
    public TipoPago Tipo { get; set; }
    public string TransaccionId { get; set; } = string.Empty;
    public string CodigoAutorizacion { get; set; } = string.Empty;
    public MarcaTarjeta MarcaTarjeta { get; set; }
    public string Ultimos4 { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
