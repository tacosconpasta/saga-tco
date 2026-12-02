using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de PUT /auth/me. El correo, la contraseña y el rol no se cambian por aquí.
/// De los campos opcionales solo se guardan los que corresponden al rol de quien
/// pide; el resto se ignora.
/// </summary>
public class ActualizarPerfilRequest
{
    [Required(ErrorMessage = "El nombre es requerido.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    public string Nombre { get; set; } = string.Empty;

    [MaxLength(80, ErrorMessage = "El nombre del emprendimiento no puede tener más de 80 caracteres.")]
    public string? NombreEmprendimiento { get; set; }

    [MaxLength(1000, ErrorMessage = "La descripción del emprendimiento no puede tener más de 1000 caracteres.")]
    public string? DescripcionEmprendimiento { get; set; }

    public List<CategoriaActividad>? Intereses { get; set; }

    [MaxLength(60, ErrorMessage = "La región favorita no puede tener más de 60 caracteres.")]
    public string? RegionFavorita { get; set; }
}
