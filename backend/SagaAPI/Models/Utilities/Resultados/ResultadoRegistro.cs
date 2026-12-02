namespace SagaAPI.Models.Utilities;

/// <summary>Desenlace de registrar un usuario.</summary>
public enum ResultadoRegistro
{
    /// <summary>El usuario quedó registrado, con su comunidad si es administrador.</summary>
    Exitoso,

    /// <summary>Ya existe una cuenta con ese correo.</summary>
    EmailEnUso,
}
