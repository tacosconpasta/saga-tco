using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace SagaAPI.Libraries.Autenticacion;

/// <summary>
/// Emite los JWT de sesión, firmados con HS256 y la clave de JWT_SECRET. La
/// autenticación es propia: ningún proveedor de identidad externo interviene, y la
/// misma clave que firma aquí es la que valida el middleware en Program.cs.
/// </summary>
public class EmisorTokens
{
    /// <summary>Emisor que llevan los tokens y que exige la validación.</summary>
    public const string Emisor = "saga-tco-api";

    /// <summary>Audiencia que llevan los tokens y que exige la validación.</summary>
    public const string Audiencia = "saga-tco-web";

    // Un valor de ejemplo no debe llegar a un despliegue: con él cualquiera firma tokens
    private const string MarcaDeEjemplo = "cambia-este-secreto";

    private const int LongitudMinima = 32;

    private readonly SigningCredentials _credenciales;
    private readonly TimeSpan           _vigencia;

    public EmisorTokens(IConfiguration configuracion, IHostEnvironment entorno)
    {
        Clave         = CrearClave(configuracion, entorno);
        _credenciales = new SigningCredentials(Clave, SecurityAlgorithms.HmacSha256);
        _vigencia     = TimeSpan.FromHours(configuracion.GetValue("JWT_HORAS_VIGENCIA", 168));
    }


    /// <summary>Clave simétrica con la que se firman y se validan los tokens.</summary>
    public SymmetricSecurityKey Clave { get; }


    /// <summary>
    /// Emite un token para el usuario. El claim "sub" lleva su id, que es lo único
    /// que la API lee del token: el rol se consulta en la base en cada petición.
    /// </summary>
    /// <param name="usuario">Usuario que inicia sesión.</param>
    /// <returns>El token serializado y el momento en que expira.</returns>
    public (string token, DateTime expiraAt) Emitir(Usuario usuario)
    {
        var expiraAt = DateTime.UtcNow.Add(_vigencia);

        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer             = Emisor,
            Audience           = Audiencia,
            Expires            = expiraAt,
            SigningCredentials = _credenciales,
            Subject            = new ClaimsIdentity(
            [
                new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
                new Claim("rol", NombresEnum.ADb(usuario.Rol)),
            ]),
        });

        return (token, expiraAt);
    }


    // Lee JWT_SECRET y rechaza los valores que no sirven para firmar
    private static SymmetricSecurityKey CrearClave(IConfiguration configuracion, IHostEnvironment entorno)
    {
        var secreto = configuracion["JWT_SECRET"]
            ?? throw new InvalidOperationException("JWT_SECRET no está configurado.");

        if (Encoding.UTF8.GetByteCount(secreto) < LongitudMinima)
            throw new InvalidOperationException($"JWT_SECRET debe tener al menos {LongitudMinima} caracteres.");

        if (!entorno.IsDevelopment() && secreto.Contains(MarcaDeEjemplo, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("JWT_SECRET conserva el valor de ejemplo. Genera uno propio para este ambiente.");

        return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secreto));
    }
}
