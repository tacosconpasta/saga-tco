using SagaAPI.Models.DTOs;
using SagaAPI.Models.Utilities;

namespace SagaAPI.Tests;

[TestFixture]
public class NombresEnumTests
{
    [Test]
    public void ADb_EscribeEnMinusculasConGuionBajo() => Assert.Multiple(() =>
    {
        Assert.That(NombresEnum.ADb(EstadoActividad.EsperandoAprobacion), Is.EqualTo("esperando_aprobacion"));
        Assert.That(NombresEnum.ADb(TipoNotificacion.AfiliacionNueva), Is.EqualTo("afiliacion_nueva"));
        Assert.That(NombresEnum.ADb(Rol.Admin), Is.EqualTo("admin"));
    });

    [Test]
    public void DeDb_InterpretaElTextoGuardado() => Assert.Multiple(() =>
    {
        Assert.That(NombresEnum.DeDb<EstadoReserva>("confirmada"), Is.EqualTo(EstadoReserva.Confirmada));
        Assert.That(NombresEnum.DeDb<EstadoActividad>("esperando_aprobacion"), Is.EqualTo(EstadoActividad.EsperandoAprobacion));
    });

    [Test]
    public void DeDb_TextoDesconocido_Lanza() =>
        Assert.That(() => { NombresEnum.DeDb<Rol>("superadmin"); },
            Throws.InvalidOperationException.With.Message.EqualTo("'superadmin' no es un valor de Rol."));

    [Test]
    public void IdaYVuelta_ConservaCadaValor([Values] CategoriaActividad categoria) =>
        Assert.That(NombresEnum.DeDb<CategoriaActividad>(NombresEnum.ADb(categoria)), Is.EqualTo(categoria));
}
