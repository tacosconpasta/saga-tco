namespace SagaAPI.Models.Responses;

/// <summary>
/// Un paquete con sus actividades y sus fechas, que es como lo pinta cualquier
/// pantalla. Todas las rutas que devuelven paquetes usan esta forma.
/// </summary>
public class PaqueteResponse
{
    public Guid Id { get; set; }
    public Guid ComunidadId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;

    /// <summary>Ids de sus actividades, en el orden que definió el administrador.</summary>
    public List<Guid> ActividadIds { get; set; } = [];

    /// <summary>Fechas en las que se ofrece, en orden ascendente.</summary>
    public List<DateOnly> Fechas { get; set; } = [];

    /// <summary>Precio por persona.</summary>
    public float Precio { get; set; }

    /// <summary>Personas que caben en cada fecha.</summary>
    public int Cupo { get; set; }

    public List<string> Fotos { get; set; } = [];

    /// <summary>false en un paquete retirado, que solo se obtiene pidiéndolo por su id.</summary>
    public bool Activo { get; set; }

    public DateTime CreatedAt { get; set; }
}
