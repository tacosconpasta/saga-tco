using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using SagaAPI.Libraries.Autenticacion;
using SagaAPI.Models.DTOs;

namespace SagaAPI.Tests;

internal sealed class Entorno(string nombre) : IHostEnvironment
{
    public string EnvironmentName { get; set; } = nombre;
    public string ApplicationName { get; set; } = "SagaAPI.Tests";
    public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
}

[TestFixture]
public class EmisorTokensTests
{
    private const string Secreto = "clave-de-prueba-para-firmar-tokens-0123456789";

    private static readonly Entorno Desarrollo = new("Development");
    private static readonly Entorno Produccion = new("Production");

    private static IConfiguration Config(string? secreto, string? horas = null)
    {
        var valores = new Dictionary<string, string?>();
        if (secreto is not null) valores["JWT_SECRET"] = secreto;
        if (horas is not null) valores["JWT_HORAS_VIGENCIA"] = horas;
        return new ConfigurationBuilder().AddInMemoryCollection(valores).Build();
    }

    private static TestDelegate Crear(string? secreto, IHostEnvironment entorno) =>
        () => { _ = new EmisorTokens(Config(secreto), entorno); };

    private static Usuario UsuarioCon(Rol rol) => new()
    {
        Id = Guid.NewGuid(), Email = "prueba@saga.com", Nombre = "Usuario de prueba", Rol = rol, Activo = true,
    };

    private static TokenValidationParameters Parametros(SecurityKey clave) => new()
    {
        ValidIssuer = EmisorTokens.Emisor,
        ValidAudience = EmisorTokens.Audiencia,
        IssuerSigningKey = clave,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
    };

    [Test]
    public void Constructor_SinSecreto_Lanza() =>
        Assert.That(Crear(null, Desarrollo),
            Throws.InvalidOperationException.With.Message.EqualTo("JWT_SECRET no está configurado."));

    [Test]
    public void Constructor_SecretoDe31Caracteres_Lanza() =>
        Assert.That(Crear(new string('a', 31), Desarrollo),
            Throws.InvalidOperationException.With.Message.EqualTo("JWT_SECRET debe tener al menos 32 caracteres."));

    [Test]
    public void Constructor_SecretoDe32Caracteres_SeAcepta() =>
        Assert.That(Crear(new string('a', 32), Desarrollo), Throws.Nothing);

    [TestCase("cambia-este-secreto-por-uno-largo-y-propio")]
    [TestCase("CAMBIA-ESTE-SECRETO-POR-UNO-LARGO-Y-PROPIO")]
    public void Constructor_SecretoDeEjemploFueraDeDesarrollo_Lanza(string secreto) =>
        Assert.That(Crear(secreto, Produccion),
            Throws.InvalidOperationException.With.Message.StartsWith("JWT_SECRET conserva el valor de ejemplo."));

    [Test]
    public void Constructor_SecretoDeEjemploEnDesarrollo_SeAcepta() =>
        Assert.That(Crear("cambia-este-secreto-por-uno-largo-y-propio", Desarrollo), Throws.Nothing);

    [Test]
    public void Constructor_SecretoPropioEnProduccion_SeAcepta() =>
        Assert.That(Crear(Secreto, Produccion), Throws.Nothing);

    [Test]
    public void Clave_SeDerivaDelSecretoConfigurado() =>
        Assert.That(new EmisorTokens(Config(Secreto), Desarrollo).Clave.Key, Is.EqualTo(Encoding.UTF8.GetBytes(Secreto)));

    [Test]
    public void Emitir_IncluyeIdentidadEmisorAudienciaYVigenciaPorDefecto()
    {
        var emisor = new EmisorTokens(Config(Secreto), Desarrollo);
        var usuario = UsuarioCon(Rol.Turista);

        var antes = DateTime.UtcNow;
        var (token, expiraAt) = emisor.Emitir(usuario);
        var despues = DateTime.UtcNow;

        var jwt = new JsonWebTokenHandler().ReadJsonWebToken(token);
        Assert.Multiple(() =>
        {
            Assert.That(jwt.Subject, Is.EqualTo(usuario.Id.ToString()));
            Assert.That(jwt.Issuer, Is.EqualTo("saga-tco-api"));
            Assert.That(jwt.Audiences, Is.EquivalentTo(new[] { "saga-tco-web" }));
            Assert.That(jwt.Alg, Is.EqualTo("HS256"));
            Assert.That(expiraAt, Is.InRange(antes.AddHours(168), despues.AddHours(168)));
            Assert.That(jwt.ValidTo, Is.EqualTo(expiraAt).Within(TimeSpan.FromSeconds(1)));
        });
    }

    [TestCase(Rol.Turista, "turista")]
    [TestCase(Rol.Proveedor, "proveedor")]
    [TestCase(Rol.Admin, "admin")]
    public void Emitir_RolEnElToken(Rol rol, string esperado)
    {
        var (token, _) = new EmisorTokens(Config(Secreto), Desarrollo).Emitir(UsuarioCon(rol));
        Assert.That(new JsonWebTokenHandler().ReadJsonWebToken(token).GetClaim("rol").Value, Is.EqualTo(esperado));
    }

    [Test]
    public void Emitir_VigenciaConfigurada_SeRespeta()
    {
        var emisor = new EmisorTokens(Config(Secreto, horas: "2"), Desarrollo);

        var antes = DateTime.UtcNow;
        var (_, expiraAt) = emisor.Emitir(UsuarioCon(Rol.Admin));

        Assert.That(expiraAt, Is.InRange(antes.AddHours(2), DateTime.UtcNow.AddHours(2)));
    }

    [Test]
    public async Task Emitir_TokenFirmado_ValidaSoloConLaClaveDelEmisor()
    {
        var emisor = new EmisorTokens(Config(Secreto), Desarrollo);
        var (token, _) = emisor.Emitir(UsuarioCon(Rol.Turista));
        var otraClave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(new string('z', 48)));

        var propia = await new JsonWebTokenHandler().ValidateTokenAsync(token, Parametros(emisor.Clave));
        var ajena = await new JsonWebTokenHandler().ValidateTokenAsync(token, Parametros(otraClave));

        Assert.Multiple(() =>
        {
            Assert.That(propia.IsValid, Is.True);
            Assert.That(ajena.IsValid, Is.False);
        });
    }
}
