using System.Text.Json;

namespace SagaAPI.Models.Utilities;

/// <summary>
/// Traduce los enums al texto con el que se guardan en la base y viajan por JSON:
/// minúsculas con guion bajo, de modo que EstadoActividad.EsperandoAprobacion es
/// 'esperando_aprobacion'. Usa la misma política que el conversor JSON registrado en
/// Program.cs, para que el valor de un CHECK de la base y el que recibe el cliente no
/// puedan separarse.
/// </summary>
public static class NombresEnum
{
    private static class Tabla<T> where T : struct, Enum
    {
        public static readonly Dictionary<T, string> Nombres =
            Enum.GetValues<T>().ToDictionary(v => v, v => JsonNamingPolicy.SnakeCaseLower.ConvertName(v.ToString()));

        public static readonly Dictionary<string, T> Valores =
            Nombres.ToDictionary(par => par.Value, par => par.Key);
    }


    /// <summary>Nombre del valor tal como se guarda en la base.</summary>
    /// <param name="valor">Miembro del enum.</param>
    /// <returns>El nombre en minúsculas con guion bajo.</returns>
    public static string ADb<T>(T valor) where T : struct, Enum => Tabla<T>.Nombres[valor];


    /// <summary>Interpreta un texto leído de la base.</summary>
    /// <param name="texto">Valor de la columna.</param>
    /// <returns>El miembro del enum.</returns>
    /// <exception cref="InvalidOperationException">
    /// El texto no corresponde a ningún miembro: el CHECK de la columna y el enum no coinciden.
    /// </exception>
    public static T DeDb<T>(string texto) where T : struct, Enum =>
        Tabla<T>.Valores.TryGetValue(texto, out var valor)
            ? valor
            : throw new InvalidOperationException($"'{texto}' no es un valor de {typeof(T).Name}.");
}
