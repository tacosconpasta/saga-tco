using SagaAPI.Libraries.Pagos;
using SagaAPI.Models.DTOs;
using SagaAPI.Models.Requests;

namespace SagaAPI.Tests;

/// <summary>Reloj detenido, para que el vencimiento de una tarjeta no dependa del día de ejecución.</summary>
internal sealed class RelojFijo(DateTimeOffset ahora) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => ahora;
}

[TestFixture]
public class PasarelaSimuladaTests
{
    // 15 de diciembre de 2026
    private static readonly DateTimeOffset Hoy = new(2026, 12, 15, 12, 0, 0, TimeSpan.Zero);

    private PasarelaSimulada _pasarela = null!;

    [SetUp]
    public void Preparar() => _pasarela = new PasarelaSimulada(new RelojFijo(Hoy));

    private static DatosTarjetaRequest Tarjeta(string numero, string vencimiento = "12/28") => new()
    {
        Numero = numero, Titular = "Camila Restrepo", Vencimiento = vencimiento, Cvc = "123",
    };

    [Test]
    public void Cobrar_TarjetaValida_ApruebaYDevuelveLaTransaccion()
    {
        var r = _pasarela.Cobrar(140m, Tarjeta("4242 4242 4242 4242"));

        Assert.Multiple(() =>
        {
            Assert.That(r.Aprobado, Is.True);
            Assert.That(r.TransaccionId, Does.Match("^txn_[0-9a-f]{24}$"));
            Assert.That(r.CodigoAutorizacion, Does.Match("^[0-9]{6}$"));
            Assert.That(r.Marca, Is.EqualTo(MarcaTarjeta.Visa));
            Assert.That(r.Ultimos4, Is.EqualTo("4242"));
            Assert.That(r.Moneda, Is.EqualTo("USD"));
            Assert.That(r.MotivoRechazo, Is.Null);
        });
    }

    [TestCase("11/26")] // mes anterior del mismo año
    [TestCase("01/26")]
    [TestCase("12/25")] // año anterior
    public void Cobrar_TarjetaVencida_Rechaza(string vencimiento)
    {
        var r = _pasarela.Cobrar(140m, Tarjeta("4242 4242 4242 4242", vencimiento));

        Assert.Multiple(() =>
        {
            Assert.That(r.Aprobado, Is.False);
            Assert.That(r.MotivoRechazo, Is.EqualTo("la tarjeta está vencida."));
            Assert.That(r.TransaccionId, Is.Empty);
            Assert.That(r.CodigoAutorizacion, Is.Empty);
            Assert.That(r.Marca, Is.EqualTo(MarcaTarjeta.Visa));
            Assert.That(r.Ultimos4, Is.EqualTo("4242"));
            Assert.That(r.Moneda, Is.EqualTo("USD"));
        });
    }

    [TestCase("12/26")] // mes en curso: vale hasta su último día
    [TestCase("01/27")] // año siguiente con un mes menor al actual
    [TestCase("12/28")]
    public void Cobrar_TarjetaVigente_Aprueba(string vencimiento) =>
        Assert.That(_pasarela.Cobrar(140m, Tarjeta("4242 4242 4242 4242", vencimiento)).Aprobado, Is.True);

    [Test]
    public void Cobrar_TarjetaSinFondos_Rechaza()
    {
        var r = _pasarela.Cobrar(140m, Tarjeta("4000 0000 0000 0002"));

        Assert.Multiple(() =>
        {
            Assert.That(r.Aprobado, Is.False);
            Assert.That(r.MotivoRechazo, Is.EqualTo("fondos insuficientes."));
            Assert.That(r.TransaccionId, Is.Empty);
            Assert.That(r.Marca, Is.EqualTo(MarcaTarjeta.Visa));
            Assert.That(r.Ultimos4, Is.EqualTo("0002"));
        });
    }

    [Test]
    public void Cobrar_TarjetaSinFondosYVencida_InformaElVencimiento() =>
        Assert.That(_pasarela.Cobrar(140m, Tarjeta("4000 0000 0000 0002", "11/26")).MotivoRechazo,
            Is.EqualTo("la tarjeta está vencida."));

    [TestCase("4242424242424242", MarcaTarjeta.Visa)]
    [TestCase("5105105105105100", MarcaTarjeta.Mastercard)] // 51: inicio del rango
    [TestCase("5555555555554444", MarcaTarjeta.Mastercard)] // 55: fin del rango
    [TestCase("2221000000000009", MarcaTarjeta.Mastercard)] // 2221: inicio del rango
    [TestCase("2720990000000007", MarcaTarjeta.Mastercard)] // 2720: fin del rango
    [TestCase("340000000000009", MarcaTarjeta.Amex)]
    [TestCase("378282246310005", MarcaTarjeta.Amex)]
    [TestCase("5000000000000009", MarcaTarjeta.Otra)] // 50
    [TestCase("5600000000000004", MarcaTarjeta.Otra)] // 56
    [TestCase("2220990000000001", MarcaTarjeta.Otra)] // 2220
    [TestCase("2721000000000004", MarcaTarjeta.Otra)] // 2721
    [TestCase("3500000000000001", MarcaTarjeta.Otra)] // 35
    [TestCase("6011111111111117", MarcaTarjeta.Otra)]
    public void Cobrar_DeduceLaMarca(string numero, MarcaTarjeta esperada)
    {
        var r = _pasarela.Cobrar(50m, Tarjeta(numero));

        Assert.Multiple(() =>
        {
            Assert.That(r.Aprobado, Is.True);
            Assert.That(r.Marca, Is.EqualTo(esperada));
            Assert.That(r.Ultimos4, Is.EqualTo(numero[^4..]));
        });
    }

    [Test]
    public void Cobrar_DosCobros_GeneranTransaccionesDistintas()
    {
        var a = _pasarela.Cobrar(10m, Tarjeta("4242424242424242"));
        var b = _pasarela.Cobrar(10m, Tarjeta("4242424242424242"));
        Assert.That(a.TransaccionId, Is.Not.EqualTo(b.TransaccionId));
    }
}
