using System.Text.Json;
using Npgsql;
using NpgsqlTypes;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Clase base de acceso a datos. Todas las subclases comparten el mismo pool de
/// conexiones a PostgreSQL, que Program.cs registra una sola vez.
/// Registrar cada subclase como Singleton en el contenedor de inyección de dependencias.
/// </summary>
/// <param name="pool">Pool de conexiones compartido (thread-safe, reutilizable entre peticiones).</param>
public class BaseDatos(NpgsqlDataSource pool)
{
    protected readonly NpgsqlDataSource _pool = pool;


    /// <summary>
    /// Inserta una notificación dentro de la transacción del llamador, para que el
    /// aviso exista si y solo si el cambio que lo origina quedó guardado.
    /// </summary>
    /// <param name="conexion">Conexión sobre la que corre la transacción.</param>
    /// <param name="tx">Transacción en curso.</param>
    /// <param name="usuarioId">Destinatario.</param>
    /// <param name="tipo">Tipo de notificación.</param>
    /// <param name="titulo">Título corto.</param>
    /// <param name="cuerpo">Texto de la notificación.</param>
    /// <param name="claveDato">Nombre del identificador al que apunta: "reservaId", "actividadId" o "comunidadId".</param>
    /// <param name="valorDato">Id del objeto al que apunta.</param>
    protected static async Task NotificarAsync(
        NpgsqlConnection conexion, NpgsqlTransaction tx, Guid usuarioId, TipoNotificacion tipo,
        string titulo, string cuerpo, string claveDato, Guid valorDato)
    {
        await using var cmd = new NpgsqlCommand(@"
            INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, datos)
            VALUES (@usuario_id, @tipo, @titulo, @cuerpo, @datos)", conexion, tx);

        cmd.Parameters.AddWithValue("usuario_id", usuarioId);
        cmd.Parameters.AddWithValue("tipo",       NombresEnum.ADb(tipo));
        cmd.Parameters.AddWithValue("titulo",     titulo);
        cmd.Parameters.AddWithValue("cuerpo",     cuerpo);
        cmd.Parameters.Add(new NpgsqlParameter("datos", NpgsqlDbType.Jsonb)
        {
            Value = JsonSerializer.Serialize(new Dictionary<string, string> { [claveDato] = valorDato.ToString() }),
        });

        await cmd.ExecuteNonQueryAsync();
    }


    /// <summary>Valor para un parámetro que admite NULL.</summary>
    /// <param name="valor">Valor, o null.</param>
    /// <returns>El valor, o DBNull.Value si es null.</returns>
    protected static object ONull(object? valor) => valor ?? DBNull.Value;


    /// <summary>Un texto opcional en blanco se guarda como NULL, no como cadena vacía.</summary>
    /// <param name="texto">Texto recibido.</param>
    /// <returns>El texto sin espacios en los extremos, o null si quedó vacío.</returns>
    protected static string? Limpiar(string? texto) =>
        string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
