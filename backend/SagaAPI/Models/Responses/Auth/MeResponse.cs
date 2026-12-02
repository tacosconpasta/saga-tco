namespace SagaAPI.Models.Responses;

/// <summary>
/// Perfil completo del usuario autenticado. Es la única respuesta que lleva el correo
/// de quien pregunta y sus preferencias.
/// </summary>
public class MeResponse
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public Rol Rol { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public List<CategoriaActividad> Intereses { get; set; } = [];
    public string? RegionFavorita { get; set; }
    public string? NombreEmprendimiento { get; set; }
    public string? DescripcionEmprendimiento { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>Arma el perfil a partir de la fila de usuarios.</summary>
    /// <param name="usuario">Usuario ya resuelto.</param>
    /// <returns>El perfil que recibe el cliente.</returns>
    public static MeResponse Desde(Usuario usuario) => new()
    {
        Id                        = usuario.Id,
        Email                     = usuario.Email,
        Rol                       = usuario.Rol,
        Nombre                    = usuario.Nombre,
        Intereses                 = usuario.Intereses,
        RegionFavorita            = usuario.RegionFavorita,
        NombreEmprendimiento      = usuario.NombreEmprendimiento,
        DescripcionEmprendimiento = usuario.DescripcionEmprendimiento,
        CreatedAt                 = usuario.CreatedAt,
    };
}
