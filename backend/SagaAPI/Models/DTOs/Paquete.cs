namespace SagaAPI.Models.DTOs;

// Las actividades y las fechas del paquete viven en paquetes_actividades y
// paquetes_fechas. La forma que las reúne es PaqueteResponse.
public class Paquete
{
    public Guid Id { get; set; }
    public Guid ComunidadId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public float Precio { get; set; }
    public int Cupo { get; set; }
    public List<string> Fotos { get; set; } = [];
    public bool Activo { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
