using Npgsql;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Aplica al arrancar las migraciones de sql/migraciones que falten, en orden de
/// nombre, y siembra los datos de demostración de sql/seeds.
///
/// Cada archivo corre en su propia transacción y queda anotado en
/// migraciones_aplicadas, así que un archivo ya aplicado no vuelve a ejecutarse. Un
/// candado consultivo de PostgreSQL serializa a las réplicas que arranquen a la vez.
///
/// Los datos de demostración solo se siembran si DATOS_DEMO vale true y la tabla
/// usuarios está vacía.
/// </summary>
/// <param name="pool">Pool de conexiones.</param>
/// <param name="configuracion">De aquí salen DATOS_DEMO y SQL_DIR.</param>
/// <param name="logger">Registro de lo que se aplica.</param>
public class Migrador(NpgsqlDataSource pool, IConfiguration configuracion, ILogger<Migrador> logger)
{
    // Clave arbitraria del candado consultivo. Solo tiene que ser la misma en todas las réplicas.
    private const long ClaveCandado = 7242_2026;

    private const int IntentosConexion = 30;

    private static readonly TimeSpan EsperaEntreIntentos = TimeSpan.FromSeconds(2);


    /// <summary>
    /// Espera a que la base acepte conexiones, aplica las migraciones pendientes y
    /// siembra los datos de demostración si corresponde.
    /// </summary>
    /// <param name="ct">Cancela la espera y la aplicación.</param>
    /// <exception cref="NpgsqlException">La base no respondió, o un archivo falló. La API no debe arrancar.</exception>
    public async Task AplicarAsync(CancellationToken ct = default)
    {
        await using var conexion = await ConectarAsync(ct);

        await EjecutarAsync(conexion, null, $"SELECT pg_advisory_lock({ClaveCandado})", ct);
        try
        {
            await EjecutarAsync(conexion, null, @"
                CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
                    archivo      text         PRIMARY KEY,
                    aplicada_at  timestamptz  NOT NULL DEFAULT now()
                )", ct);

            foreach (var ruta in Archivos("migraciones"))
            {
                var archivo = Path.GetFileName(ruta);
                if (await YaAplicadaAsync(conexion, archivo, ct)) continue;

                logger.LogInformation("Aplicando migración {Archivo}...", archivo);

                await using var tx = await conexion.BeginTransactionAsync(ct);
                await EjecutarAsync(conexion, tx, await File.ReadAllTextAsync(ruta, ct), ct);

                await using (var cmd = new NpgsqlCommand(
                    "INSERT INTO migraciones_aplicadas (archivo) VALUES (@archivo)", conexion, tx))
                {
                    cmd.Parameters.AddWithValue("archivo", archivo);
                    await cmd.ExecuteNonQueryAsync(ct);
                }

                await tx.CommitAsync(ct);
            }

            await SembrarAsync(conexion, ct);
        }
        finally
        {
            await EjecutarAsync(conexion, null, $"SELECT pg_advisory_unlock({ClaveCandado})", CancellationToken.None);
        }
    }


    // Siembra sql/seeds en una sola transacción, si está habilitado y no hay usuarios
    private async Task SembrarAsync(NpgsqlConnection conexion, CancellationToken ct)
    {
        if (!configuracion.GetValue("DATOS_DEMO", false)) return;

        await using (var cmd = new NpgsqlCommand("SELECT EXISTS (SELECT 1 FROM usuarios)", conexion))
        {
            if (await cmd.ExecuteScalarAsync(ct) is true) return;
        }

        await using var tx = await conexion.BeginTransactionAsync(ct);
        foreach (var ruta in Archivos("seeds"))
        {
            logger.LogInformation("Sembrando {Archivo}...", Path.GetFileName(ruta));
            await EjecutarAsync(conexion, tx, await File.ReadAllTextAsync(ruta, ct), ct);
        }
        await tx.CommitAsync(ct);
    }


    // PostgreSQL puede tardar unos segundos en aceptar conexiones después de que su
    // contenedor arranca, así que la primera conexión se reintenta
    private async Task<NpgsqlConnection> ConectarAsync(CancellationToken ct)
    {
        for (int intento = 1; ; intento++)
        {
            try
            {
                return await pool.OpenConnectionAsync(ct);
            }
            catch (Exception ex) when (ex is NpgsqlException or System.Net.Sockets.SocketException && intento < IntentosConexion)
            {
                logger.LogWarning("La base de datos no responde (intento {Intento} de {Total}): {Mensaje}",
                    intento, IntentosConexion, ex.Message);
                await Task.Delay(EsperaEntreIntentos, ct);
            }
        }
    }


    private static async Task<bool> YaAplicadaAsync(NpgsqlConnection conexion, string archivo, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand(
            "SELECT EXISTS (SELECT 1 FROM migraciones_aplicadas WHERE archivo = @archivo)", conexion);
        cmd.Parameters.AddWithValue("archivo", archivo);
        return await cmd.ExecuteScalarAsync(ct) is true;
    }


    private static async Task EjecutarAsync(NpgsqlConnection conexion, NpgsqlTransaction? tx, string sql, CancellationToken ct)
    {
        await using var cmd = new NpgsqlCommand(sql, conexion, tx);
        await cmd.ExecuteNonQueryAsync(ct);
    }


    // Archivos .sql de una subcarpeta de sql/, en orden de nombre. Por defecto sql/
    // está junto al ensamblado, que es donde la deja la compilación
    private string[] Archivos(string subcarpeta)
    {
        var raiz    = configuracion["SQL_DIR"] ?? Path.Combine(AppContext.BaseDirectory, "sql");
        var carpeta = Path.Combine(raiz, subcarpeta);

        if (!Directory.Exists(carpeta))
        {
            logger.LogWarning("No existe la carpeta {Carpeta}; no hay nada que aplicar.", carpeta);
            return [];
        }

        var archivos = Directory.GetFiles(carpeta, "*.sql");
        Array.Sort(archivos, StringComparer.Ordinal);
        return archivos;
    }
}
