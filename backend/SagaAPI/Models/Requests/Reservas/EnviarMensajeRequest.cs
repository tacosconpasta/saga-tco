using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /reservas/{id}/mensajes. El autor es el del token.
/// </summary>
public class EnviarMensajeRequest
{
    [Required(ErrorMessage = "El mensaje es requerido.")]
    [MaxLength(2000, ErrorMessage = "El mensaje no puede tener más de 2000 caracteres.")]
    public string Cuerpo { get; set; } = string.Empty;
}
