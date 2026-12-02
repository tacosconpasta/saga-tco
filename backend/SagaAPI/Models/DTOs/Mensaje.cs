namespace SagaAPI.Models.DTOs;

public class Mensaje
{
    public Guid Id { get; set; }
    public Guid ReservaId { get; set; }
    public Guid AutorId { get; set; }
    public string Cuerpo { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
