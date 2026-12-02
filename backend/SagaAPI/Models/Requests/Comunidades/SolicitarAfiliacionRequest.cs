using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /afiliaciones. El proveedor es el del token, no un campo del cuerpo.
/// </summary>
public class SolicitarAfiliacionRequest
{
    [Required(ErrorMessage = "La comunidad es requerida.")]
    public Guid? ComunidadId { get; set; }

    [MaxLength(1000, ErrorMessage = "El mensaje no puede tener más de 1000 caracteres.")]
    public string? Mensaje { get; set; }
}
