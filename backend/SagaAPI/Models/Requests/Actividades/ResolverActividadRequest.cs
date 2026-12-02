using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de PUT /actividades/{id}/resolucion. Solo admite 'aprobada' o 'rechazada'.
/// </summary>
public class ResolverActividadRequest
{
    [Required(ErrorMessage = "El estado es requerido.")]
    public EstadoActividad? Estado { get; set; }

    [MaxLength(500, ErrorMessage = "La nota de revisión no puede tener más de 500 caracteres.")]
    public string? NotaRevision { get; set; }
}
