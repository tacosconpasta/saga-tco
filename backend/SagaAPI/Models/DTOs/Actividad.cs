namespace SagaAPI.Models.DTOs;

public enum EstadoActividad
{
    EsperandoAprobacion,
    Aprobada,
    Rechazada
}

public class Actividad
{
    public Guid Id { get; set; }
    public Guid ProveedorId { get; set; }
    public Guid ComunidadId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string Duracion { get; set; } = string.Empty;
    public float Precio { get; set; }
    public List<string> Fotos { get; set; } = [];
    public CategoriaActividad Categoria { get; set; }
    public int Capacidad { get; set; }
    public EstadoActividad Estado { get; set; }
    public string? NotaRevision { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
