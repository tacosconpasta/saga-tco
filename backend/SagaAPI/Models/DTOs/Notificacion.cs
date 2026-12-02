namespace SagaAPI.Models.DTOs;

public enum TipoNotificacion
{
    AfiliacionNueva,
    AfiliacionResuelta,
    ActividadNueva,
    ActividadResuelta,
    ReservaConfirmada,
    ReservaCancelada,
    MensajeNuevo
}

public class Notificacion
{
    public Guid Id { get; set; }
    public Guid UsuarioId { get; set; }
    public TipoNotificacion Tipo { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Cuerpo { get; set; } = string.Empty;
    public bool Leida { get; set; }
    public Dictionary<string, string> Datos { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}
