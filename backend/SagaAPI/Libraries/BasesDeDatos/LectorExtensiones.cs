using Npgsql;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Lecturas por nombre de columna sobre NpgsqlDataReader, con las conversiones que
/// comparten todos los mapeadores: numeric a float, texto a enum y NULL a null.
/// </summary>
internal static class LectorExtensiones
{
    public static Guid Id(this NpgsqlDataReader r, string columna) => r.GetGuid(r.GetOrdinal(columna));

    public static string Texto(this NpgsqlDataReader r, string columna) => r.GetString(r.GetOrdinal(columna));

    public static string? TextoONull(this NpgsqlDataReader r, string columna)
    {
        int i = r.GetOrdinal(columna);
        return r.IsDBNull(i) ? null : r.GetString(i);
    }

    public static int Entero(this NpgsqlDataReader r, string columna) => r.GetInt32(r.GetOrdinal(columna));

    public static bool Booleano(this NpgsqlDataReader r, string columna) => r.GetBoolean(r.GetOrdinal(columna));

    /// <summary>Lee una columna numeric como float, que es el tipo que usan los DTOs.</summary>
    public static float Numero(this NpgsqlDataReader r, string columna) => (float)r.GetDecimal(r.GetOrdinal(columna));

    public static DateTime Momento(this NpgsqlDataReader r, string columna) => r.GetDateTime(r.GetOrdinal(columna));

    public static DateTime? MomentoONull(this NpgsqlDataReader r, string columna)
    {
        int i = r.GetOrdinal(columna);
        return r.IsDBNull(i) ? null : r.GetDateTime(i);
    }

    public static DateOnly Dia(this NpgsqlDataReader r, string columna) => r.GetFieldValue<DateOnly>(r.GetOrdinal(columna));

    public static List<string> Textos(this NpgsqlDataReader r, string columna) =>
        [.. r.GetFieldValue<string[]>(r.GetOrdinal(columna))];

    /// <summary>Lee una columna de texto restringida por CHECK como su enum.</summary>
    public static T Enum<T>(this NpgsqlDataReader r, string columna) where T : struct, Enum =>
        NombresEnum.DeDb<T>(r.GetString(r.GetOrdinal(columna)));
}
