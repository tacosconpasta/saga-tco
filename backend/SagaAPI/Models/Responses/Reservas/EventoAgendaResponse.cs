namespace SagaAPI.Models.Responses;

/// <summary>
/// Una reserva confirmada vista como día ocupado del calendario. Lleva solo el primer
/// nombre del turista: es lo que muestra la agenda, y un proveedor no tiene por qué
/// recibir los datos de contacto de la reserva.
/// </summary>
public class EventoAgendaResponse
{
    public DateOnly Fecha { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Turista { get; set; } = string.Empty;
    public int Personas { get; set; }
}
