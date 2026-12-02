using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de la petición para registrar un usuario. Los campos de emprendimiento solo
/// se guardan para un proveedor, los de preferencias para un turista, y Comunidad es
/// obligatoria para un administrador: su comunidad se crea en la misma transacción.
///
/// El tope de 72 caracteres de la contraseña es el de bcrypt, que ignora lo que pase
/// de ahí.
/// </summary>
public class RegisterRequest
{
    [Required(ErrorMessage = "El tipo de cuenta es requerido.")]
    public Rol? Rol { get; set; }

    [Required(ErrorMessage = "El nombre es requerido.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "El correo electrónico es requerido.")]
    [MaxLength(254, ErrorMessage = "El correo electrónico no puede tener más de 254 caracteres.")]
    [EmailAddress(ErrorMessage = "El formato del correo electrónico no es válido.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es requerida.")]
    [StringLength(72, MinimumLength = 6, ErrorMessage = "La contraseña debe tener entre 6 y 72 caracteres.")]
    public string Password { get; set; } = string.Empty;

    [MaxLength(80, ErrorMessage = "El nombre del emprendimiento no puede tener más de 80 caracteres.")]
    public string? NombreEmprendimiento { get; set; }

    [MaxLength(1000, ErrorMessage = "La descripción del emprendimiento no puede tener más de 1000 caracteres.")]
    public string? DescripcionEmprendimiento { get; set; }

    public List<CategoriaActividad>? Intereses { get; set; }

    [MaxLength(60, ErrorMessage = "La región favorita no puede tener más de 60 caracteres.")]
    public string? RegionFavorita { get; set; }

    public DatosComunidadRequest? Comunidad { get; set; }
}
