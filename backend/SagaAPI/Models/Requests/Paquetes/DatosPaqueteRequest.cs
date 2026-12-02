using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /paquetes y de PUT /paquetes/{id}. La comunidad es la del
/// administrador del token. El orden de ActividadIds es el orden en que el paquete
/// muestra sus actividades.
/// </summary>
public class DatosPaqueteRequest
{
    [Required(ErrorMessage = "El título es requerido.")]
    [MaxLength(120, ErrorMessage = "El título no puede tener más de 120 caracteres.")]
    public string Titulo { get; set; } = string.Empty;

    [MaxLength(4000, ErrorMessage = "La descripción no puede tener más de 4000 caracteres.")]
    public string? Descripcion { get; set; }

    [Required(ErrorMessage = "Selecciona al menos una actividad.")]
    [MinLength(1, ErrorMessage = "Selecciona al menos una actividad.")]
    [MaxLength(30, ErrorMessage = "Un paquete admite hasta 30 actividades.")]
    public List<Guid> ActividadIds { get; set; } = [];

    [Required(ErrorMessage = "Agrega al menos una fecha.")]
    [MinLength(1, ErrorMessage = "Agrega al menos una fecha.")]
    [MaxLength(366, ErrorMessage = "Un paquete admite hasta 366 fechas.")]
    public List<DateOnly> Fechas { get; set; } = [];

    [Range(0.01, 99999999.99, ErrorMessage = "El precio debe ser mayor a 0.")]
    public decimal Precio { get; set; }

    [Range(1, 500, ErrorMessage = "El cupo debe ser mayor a 0.")]
    public int Cupo { get; set; }

    [MaxLength(12, ErrorMessage = "Un paquete admite hasta 12 fotos.")]
    public List<string>? Fotos { get; set; }
}
