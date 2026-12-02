namespace SagaAPI.Models.Responses;

/// <summary>
/// Lo que un usuario puede saber de otro con el que tiene relación: el nombre que se
/// muestra junto a una solicitud, una actividad, una reserva o un mensaje.
/// </summary>
public class UsuarioPublicoResponse
{
    public Guid Id { get; set; }
    public Rol Rol { get; set; }
    public string Nombre { get; set; } = string.Empty;

    /// <summary>
    /// Solo cuando quien pregunta es administrador de comunidad, que gestiona a esos
    /// proveedores y turistas, o cuando la entrada es la del propio usuario. Null en
    /// cualquier otro caso.
    /// </summary>
    public string? Email { get; set; }

    public string? NombreEmprendimiento { get; set; }
    public string? DescripcionEmprendimiento { get; set; }
}
