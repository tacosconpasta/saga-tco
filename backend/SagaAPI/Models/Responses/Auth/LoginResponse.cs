namespace SagaAPI.Models.Responses;

/// <summary>
/// Respuesta de POST /auth/login y de POST /auth/register. Lleva el token de sesión y
/// el perfil, para que el cliente inicie la sesión sin una llamada adicional a /auth/me.
/// </summary>
public class LoginResponse
{
    public string AccessToken { get; set; } = string.Empty;

    /// <summary>Momento en que el token deja de ser válido.</summary>
    public DateTime ExpiraAt { get; set; }

    public MeResponse Usuario { get; set; } = new();
}
