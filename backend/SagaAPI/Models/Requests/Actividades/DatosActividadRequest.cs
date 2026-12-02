using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /actividades y de PUT /actividades/{id}. No lleva proveedor ni
/// comunidad: el proveedor es el del token y la comunidad es aquella en la que tiene
/// una afiliación aprobada.
/// </summary>
public class DatosActividadRequest
{
    [Required(ErrorMessage = "El título es requerido.")]
    [MaxLength(120, ErrorMessage = "El título no puede tener más de 120 caracteres.")]
    public string Titulo { get; set; } = string.Empty;

    [Required(ErrorMessage = "La descripción es requerida.")]
    [MaxLength(4000, ErrorMessage = "La descripción no puede tener más de 4000 caracteres.")]
    public string Descripcion { get; set; } = string.Empty;

    [MaxLength(40, ErrorMessage = "La duración no puede tener más de 40 caracteres.")]
    public string? Duracion { get; set; }

    [Range(0.01, 99999999.99, ErrorMessage = "El precio debe ser mayor a 0.")]
    public decimal Precio { get; set; }

    [Range(1, 10000, ErrorMessage = "La capacidad debe ser mayor a 0.")]
    public int Capacidad { get; set; }

    [Required(ErrorMessage = "La categoría es requerida.")]
    public CategoriaActividad? Categoria { get; set; }

    /// <summary>En una edición, null conserva las fotos que la actividad ya tenía.</summary>
    [MaxLength(12, ErrorMessage = "Una actividad admite hasta 12 fotos.")]
    public List<string>? Fotos { get; set; }
}
