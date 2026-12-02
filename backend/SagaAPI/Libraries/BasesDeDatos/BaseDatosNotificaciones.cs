using System.Text.Json;
using Npgsql;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Lectura y marcado de las notificaciones de un usuario. Las notificaciones no se
/// crean desde aquí: las inserta BaseDatos.NotificarAsync dentro de la transacción
/// del cambio que las origina.
/// </summary>
public class BaseDatosNotificaciones(NpgsqlDataSource pool) : BaseDatos(pool)
{
    // Tope de sanidad del centro de notificaciones
    private const int MaximoListado = 100;


    /// <summary>Notificaciones de un usuario, de la más reciente a la más antigua.</summary>
    public async Task<List<Notificacion>> ListarAsync(Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT id, usuario_id, tipo, titulo, cuerpo, leida, datos, created_at
            FROM   notificaciones
            WHERE  usuario_id = @usuario_id
            ORDER  BY created_at DESC
            LIMIT  {MaximoListado}");
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);

        await using var reader = await cmd.ExecuteReaderAsync();
        var notificaciones = new List<Notificacion>();

        while (await reader.ReadAsync())
        {
            var datos = reader.TextoONull("datos");

            notificaciones.Add(new Notificacion
            {
                Id        = reader.Id("id"),
                UsuarioId = reader.Id("usuario_id"),
                Tipo      = reader.Enum<TipoNotificacion>("tipo"),
                Titulo    = reader.Texto("titulo"),
                Cuerpo    = reader.Texto("cuerpo"),
                Leida     = reader.Booleano("leida"),
                Datos     = datos is null ? [] : JsonSerializer.Deserialize<Dictionary<string, string>>(datos) ?? [],
                CreatedAt = reader.Momento("created_at"),
            });
        }

        return notificaciones;
    }


    /// <summary>Marca como leída una notificación del usuario.</summary>
    /// <returns>false si la notificación no existe o es de otro usuario.</returns>
    public async Task<bool> MarcarLeidaAsync(Guid id, Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand(
            "UPDATE notificaciones SET leida = true WHERE id = @id AND usuario_id = @usuario_id");
        cmd.Parameters.AddWithValue("id",         id);
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);
        return await cmd.ExecuteNonQueryAsync() > 0;
    }


    /// <summary>Marca como leídas todas las notificaciones pendientes del usuario.</summary>
    public async Task MarcarTodasLeidasAsync(Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand(
            "UPDATE notificaciones SET leida = true WHERE usuario_id = @usuario_id AND NOT leida");
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);
        await cmd.ExecuteNonQueryAsync();
    }
}
