using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de la petición para iniciar sesión.
/// </summary>
public class LoginRequest
{
    [Required(ErrorMessage = "El correo electrónico es requerido.")]
    [MaxLength(254, ErrorMessage = "El correo electrónico no puede tener más de 254 caracteres.")]
    [EmailAddress(ErrorMessage = "El formato del correo electrónico no es válido.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es requerida.")]
    [MaxLength(72, ErrorMessage = "La contraseña no puede tener más de 72 caracteres.")]
    public string Password { get; set; } = string.Empty;
}
