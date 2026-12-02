using System.Security.Cryptography;

namespace SagaAPI.Libraries.Pagos;

/// <summary>
/// Respuesta de la pasarela a un intento de cobro. Con Aprobado en true lleva los
/// datos de la transacción; con false, solo el motivo del rechazo.
/// </summary>
/// <param name="Aprobado">Si el cobro se realizó.</param>
/// <param name="TransaccionId">Referencia de la transacción en la pasarela.</param>
/// <param name="CodigoAutorizacion">Código de autorización del emisor de la tarjeta.</param>
/// <param name="Marca">Marca de la tarjeta, deducida de su número.</param>
/// <param name="Ultimos4">Cuatro últimos dígitos de la tarjeta.</param>
/// <param name="Moneda">Código ISO 4217 de la moneda del cobro.</param>
/// <param name="MotivoRechazo">Texto para mostrar al usuario cuando el cobro no se realizó.</param>
public record RespuestaPasarela(
    bool         Aprobado,
    string       TransaccionId,
    string       CodigoAutorizacion,
    MarcaTarjeta Marca,
    string       Ultimos4,
    string       Moneda,
    string?      MotivoRechazo);


/// <summary>
/// Pasarela de pagos simulada. Ocupa el lugar de un procesador externo: recibe los
/// datos de la tarjeta y el monto, decide si el cobro se aprueba y devuelve lo que un
/// procesador devolvería. No mueve dinero ni sale del proceso de la API.
///
/// Los datos de la tarjeta viven solo durante la llamada: esta clase no los guarda ni
/// los escribe en el log, y de ellos solo salen la marca y los cuatro últimos dígitos.
///
/// Reglas del cobro: se rechaza una tarjeta vencida y se rechaza la tarjeta de prueba
/// NumeroSinFondos; cualquier otra tarjeta con formato válido se aprueba.
/// </summary>
public class PasarelaSimulada
{
    /// <summary>Tarjeta de prueba que la pasarela rechaza siempre por fondos insuficientes.</summary>
    public const string NumeroSinFondos = "4000000000000002";

    private const string Moneda = "USD";

    private readonly TimeProvider _reloj;

    /// <param name="reloj">Reloj con el que se decide si una tarjeta está vencida.</param>
    public PasarelaSimulada(TimeProvider reloj) => _reloj = reloj;


    /// <summary>Intenta cobrar un monto a una tarjeta.</summary>
    /// <param name="monto">Monto a cobrar, calculado por el servidor y mayor que cero.</param>
    /// <param name="tarjeta">Datos de la tarjeta, ya validados en su formato.</param>
    /// <returns>La transacción aprobada, o el rechazo con su motivo.</returns>
    public RespuestaPasarela Cobrar(decimal monto, DatosTarjetaRequest tarjeta)
    {
        string numero   = SoloDigitos(tarjeta.Numero);
        var    marca    = MarcaDe(numero);
        string ultimos4 = numero[^4..];

        if (EstaVencida(tarjeta.Vencimiento))
            return Rechazo(marca, ultimos4, "la tarjeta está vencida.");

        if (numero == NumeroSinFondos)
            return Rechazo(marca, ultimos4, "fondos insuficientes.");

        return new RespuestaPasarela(
            Aprobado:           true,
            TransaccionId:      "txn_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(12)).ToLowerInvariant(),
            CodigoAutorizacion: RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6"),
            Marca:              marca,
            Ultimos4:           ultimos4,
            Moneda:             Moneda,
            MotivoRechazo:      null);
    }


    private static RespuestaPasarela Rechazo(MarcaTarjeta marca, string ultimos4, string motivo) =>
        new(false, string.Empty, string.Empty, marca, ultimos4, Moneda, motivo);

    private static string SoloDigitos(string texto) => new(texto.Where(char.IsAsciiDigit).ToArray());

    // Una tarjeta vale hasta el último día del mes de su vencimiento (MM/AA)
    private bool EstaVencida(string vencimiento)
    {
        int mes  = int.Parse(vencimiento[..2]);
        int anio = 2000 + int.Parse(vencimiento[3..]);
        var hoy  = _reloj.GetUtcNow();

        return anio < hoy.Year || (anio == hoy.Year && mes < hoy.Month);
    }

    // Rangos de los primeros dígitos que identifican a cada marca
    private static MarcaTarjeta MarcaDe(string numero)
    {
        int dos    = int.Parse(numero[..2]);
        int cuatro = int.Parse(numero[..4]);

        if (numero[0] == '4') return MarcaTarjeta.Visa;
        if (dos is >= 51 and <= 55 || cuatro is >= 2221 and <= 2720) return MarcaTarjeta.Mastercard;
        if (dos is 34 or 37) return MarcaTarjeta.Amex;

        return MarcaTarjeta.Otra;
    }
}
