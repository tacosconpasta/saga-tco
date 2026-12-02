using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Cuerpo de POST /reservas. No lleva montos: el total y el cargo se calculan en el
/// servidor con el precio del paquete y la política de pago de la comunidad. El
/// turista es el del token.
/// </summary>
public class CrearReservaRequest
{
    [Required(ErrorMessage = "El paquete es requerido.")]
    public Guid? PaqueteId { get; set; }

    [Required(ErrorMessage = "La fecha es requerida.")]
    public DateOnly? Fecha { get; set; }

    [Range(1, 500, ErrorMessage = "El número de personas debe ser mayor a 0.")]
    public int Personas { get; set; }

    [Required(ErrorMessage = "El nombre de contacto es requerido.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre de contacto debe tener entre 2 y 80 caracteres.")]
    public string NombreContacto { get; set; } = string.Empty;

    [Required(ErrorMessage = "El teléfono de contacto es requerido.")]
    [StringLength(30, MinimumLength = 6, ErrorMessage = "El teléfono de contacto debe tener entre 6 y 30 caracteres.")]
    public string TelefonoContacto { get; set; } = string.Empty;

    [MaxLength(1000, ErrorMessage = "Las notas no pueden tener más de 1000 caracteres.")]
    public string? Notas { get; set; }

    [Required(ErrorMessage = "La modalidad de pago es requerida.")]
    public TipoPago? TipoPago { get; set; }

    /// <summary>Descripción del medio de pago simulado, como "Tarjeta •••• 4242".</summary>
    [Required(ErrorMessage = "El método de pago es requerido.")]
    [MaxLength(40, ErrorMessage = "El método de pago no puede tener más de 40 caracteres.")]
    public string Metodo { get; set; } = string.Empty;
}
