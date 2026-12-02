using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Datos editables de una comunidad. Es el cuerpo de POST /comunidades y de
/// PUT /comunidades/{id}, y viaja anidado en RegisterRequest cuando quien se registra
/// es un administrador. Los topes son los de las columnas de comunidades.
/// </summary>
public class DatosComunidadRequest
{
    [Required(ErrorMessage = "El nombre de la comunidad es requerido.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre de la comunidad debe tener entre 2 y 80 caracteres.")]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "La región es requerida.")]
    [MaxLength(60, ErrorMessage = "La región no puede tener más de 60 caracteres.")]
    public string Region { get; set; } = string.Empty;

    [MaxLength(2000, ErrorMessage = "La descripción no puede tener más de 2000 caracteres.")]
    public string? Descripcion { get; set; }

    [MaxLength(500, ErrorMessage = "La foto no puede tener más de 500 caracteres.")]
    public string? Foto { get; set; }

    [MaxLength(60, ErrorMessage = "El idioma no puede tener más de 60 caracteres.")]
    public string? Idioma { get; set; }

    [Range(1, 500, ErrorMessage = "El cupo máximo debe estar entre 1 y 500.")]
    public int CupoMaximo { get; set; }

    [Required(ErrorMessage = "La política de pago es requerida.")]
    public PoliticaPago? PoliticaPago { get; set; }

    [Range(1, 100, ErrorMessage = "El porcentaje de abono debe estar entre 1 y 100.")]
    public int PorcentajeAbono { get; set; }

    [MaxLength(2000, ErrorMessage = "La política de cancelación no puede tener más de 2000 caracteres.")]
    public string? PoliticaCancelacion { get; set; }
}
