namespace SagaAPI.Models.Utilities;

/// <summary>
/// Desenlace de una baja, para que el controlador no tenga que traducir un bool a un
/// código HTTP: "no existe" y "existe pero algo depende de ella" son respuestas
/// distintas (404 y 409).
/// </summary>
public enum ResultadoBaja
{
    /// <summary>La baja se aplicó.</summary>
    Exitosa,

    /// <summary>No existe una fila con ese id, o no pertenece a quien la pide.</summary>
    NoEncontrado,

    /// <summary>La fila existe, pero algo depende de ella y la base impide borrarla.</summary>
    EnUso,
}
