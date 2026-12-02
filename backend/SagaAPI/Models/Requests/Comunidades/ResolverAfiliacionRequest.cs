using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de PUT /afiliaciones/{id}/resolucion. Solo admite 'aprobada' o 'rechazada':
/// 'pendiente' es el estado de partida y el controlador lo rechaza.
/// </summary>
public class ResolverAfiliacionRequest
{
    [Required(ErrorMessage = "El estado es requerido.")]
    public EstadoAfiliacion? Estado { get; set; }
}
