namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de crear una comunidad.</summary>
public enum ResultadoComunidad
{
    /// <summary>La comunidad quedó creada.</summary>
    Exitosa,

    /// <summary>El administrador ya gestiona una comunidad, y solo puede tener una.</summary>
    YaTieneComunidad,
}
