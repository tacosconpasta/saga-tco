using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /reservas/{id}/cancelacion. Título y motivo son obligatorios: son
/// lo que recibe el turista en la notificación.
/// </summary>
public class CancelarReservaRequest
{
    [Required(ErrorMessage = "El título es requerido.")]
    [MaxLength(120, ErrorMessage = "El título no puede tener más de 120 caracteres.")]
    public string Titulo { get; set; } = string.Empty;

    [Required(ErrorMessage = "El motivo es requerido.")]
    [MaxLength(2000, ErrorMessage = "El motivo no puede tener más de 2000 caracteres.")]
    public string Motivo { get; set; } = string.Empty;
}
