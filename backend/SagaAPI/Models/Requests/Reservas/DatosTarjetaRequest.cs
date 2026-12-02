using System.ComponentModel.DataAnnotations;

namespace SagaAPI.Models.Requests;

/// <summary>
/// Datos de la tarjeta con la que se paga una reserva. Llegan hasta la pasarela de
/// pagos y no se guardan: de ellos solo quedan la marca y los cuatro últimos dígitos
/// que la pasarela devuelve.
/// </summary>
public class DatosTarjetaRequest
{
    /// <summary>Número de la tarjeta, con o sin espacios entre grupos.</summary>
    [Required(ErrorMessage = "El número de tarjeta es requerido.")]
    [RegularExpression(@"^(\d ?){11,18}\d$", ErrorMessage = "El número de tarjeta debe tener entre 12 y 19 dígitos.")]
    public string Numero { get; set; } = string.Empty;

    [Required(ErrorMessage = "El nombre en la tarjeta es requerido.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre en la tarjeta debe tener entre 2 y 80 caracteres.")]
    public string Titular { get; set; } = string.Empty;

    /// <summary>Mes y año de vencimiento, como "12/28".</summary>
    [Required(ErrorMessage = "El vencimiento es requerido.")]
    [RegularExpression(@"^(0[1-9]|1[0-2])/\d{2}$", ErrorMessage = "El vencimiento debe tener el formato MM/AA.")]
    public string Vencimiento { get; set; } = string.Empty;

    [Required(ErrorMessage = "El CVC es requerido.")]
    [RegularExpression(@"^\d{3,4}$", ErrorMessage = "El CVC debe tener 3 o 4 dígitos.")]
    public string Cvc { get; set; } = string.Empty;
}
