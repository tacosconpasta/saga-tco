namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de crear una actividad.</summary>
public enum ResultadoActividad
{
    /// <summary>La actividad quedó en 'esperando_aprobacion'.</summary>
    Exitosa,

    /// <summary>El proveedor no tiene una afiliación aprobada en ninguna comunidad.</summary>
    SinAfiliacion,
}
