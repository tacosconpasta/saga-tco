namespace SagaAPI.Models.DTOs;

public enum PoliticaPago
{
    Completo,
    Anticipado
}

public class Comunidad
{
    public Guid Id { get; set; }
    public Guid AdminId { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Region { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string Foto { get; set; } = string.Empty;
    public string Idioma { get; set; } = string.Empty;
    public int CupoMaximo { get; set; }
    public PoliticaPago PoliticaPago { get; set; }
    public int PorcentajeAbono { get; set; }
    public string PoliticaCancelacion { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
