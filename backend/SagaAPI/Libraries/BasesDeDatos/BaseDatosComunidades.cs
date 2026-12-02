using Npgsql;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Operaciones de base de datos de las comunidades y de las afiliaciones de los
/// proveedores a ellas.
///
/// Toda escritura lleva en su WHERE a quien la pide (el administrador de la comunidad
/// o el proveedor dueño de la afiliación), de modo que una fila ajena se comporta
/// igual que una que no existe.
/// </summary>
public class BaseDatosComunidades(NpgsqlDataSource pool) : BaseDatos(pool)
{
    private const string ColumnasComunidad = @"
        id, admin_id, nombre, region, descripcion, foto, idioma, cupo_maximo,
        politica_pago, porcentaje_abono, politica_cancelacion, created_at, updated_at";

    private const string ColumnasAfiliacion = @"
        id, proveedor_id, comunidad_id, estado, mensaje, solicitada_at, resuelta_at";


    // -------------------------------------------------------------------------
    // Comunidades
    // -------------------------------------------------------------------------

    /// <summary>Todas las comunidades, de la más antigua a la más reciente. Es el listado público.</summary>
    public async Task<List<Comunidad>> ListarAsync()
    {
        await using var cmd = _pool.CreateCommand($"SELECT {ColumnasComunidad} FROM comunidades ORDER BY created_at, nombre");
        return await LeerComunidadesAsync(cmd);
    }


    /// <summary>Busca una comunidad por su id.</summary>
    /// <returns>La comunidad, o null si no existe.</returns>
    public async Task<Comunidad?> ObtenerAsync(Guid id)
    {
        await using var cmd = _pool.CreateCommand($"SELECT {ColumnasComunidad} FROM comunidades WHERE id = @id");
        cmd.Parameters.AddWithValue("id", id);
        return (await LeerComunidadesAsync(cmd)).FirstOrDefault();
    }


    /// <summary>Comunidad que gestiona un administrador.</summary>
    /// <returns>La comunidad, o null si todavía no creó ninguna.</returns>
    public async Task<Comunidad?> ObtenerPorAdminAsync(Guid adminId)
    {
        await using var cmd = _pool.CreateCommand($"SELECT {ColumnasComunidad} FROM comunidades WHERE admin_id = @admin_id");
        cmd.Parameters.AddWithValue("admin_id", adminId);
        return (await LeerComunidadesAsync(cmd)).FirstOrDefault();
    }


    /// <summary>Indica si el usuario es el administrador de la comunidad.</summary>
    public async Task<bool> EsAdminDeAsync(Guid comunidadId, Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand(
            "SELECT EXISTS (SELECT 1 FROM comunidades WHERE id = @id AND admin_id = @admin_id)");
        cmd.Parameters.AddWithValue("id",       comunidadId);
        cmd.Parameters.AddWithValue("admin_id", usuarioId);
        return await cmd.ExecuteScalarAsync() is true;
    }


    /// <summary>
    /// Crea la comunidad de un administrador. El índice único sobre admin_id es el que
    /// decide si ya tenía una, así que dos altas simultáneas no dejan dos comunidades.
    /// </summary>
    /// <returns>El desenlace y, si fue exitoso, la comunidad creada.</returns>
    public async Task<(ResultadoComunidad estado, Comunidad? comunidad)> CrearAsync(Guid adminId, DatosComunidadRequest datos)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        try
        {
            var comunidad = await InsertarComunidadAsync(conexion, tx, adminId, datos);
            await tx.CommitAsync();
            return (ResultadoComunidad.Exitosa, comunidad);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return (ResultadoComunidad.YaTieneComunidad, null);
        }
    }


    /// <summary>
    /// Inserta una comunidad dentro de la transacción del llamador. La comparte el
    /// registro de un administrador, que crea usuario y comunidad juntos.
    /// </summary>
    /// <exception cref="PostgresException">UniqueViolation si el administrador ya tiene comunidad.</exception>
    internal static async Task<Comunidad> InsertarComunidadAsync(
        NpgsqlConnection conexion, NpgsqlTransaction tx, Guid adminId, DatosComunidadRequest datos)
    {
        await using var cmd = new NpgsqlCommand($@"
            INSERT INTO comunidades
                (admin_id, nombre, region, descripcion, foto, idioma, cupo_maximo,
                 politica_pago, porcentaje_abono, politica_cancelacion)
            VALUES
                (@admin_id, @nombre, @region, @descripcion, @foto, @idioma, @cupo_maximo,
                 @politica_pago, @porcentaje_abono, @politica_cancelacion)
            RETURNING {ColumnasComunidad}", conexion, tx);

        cmd.Parameters.AddWithValue("admin_id", adminId);
        AsignarDatos(cmd, datos);

        await using var reader = await cmd.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapearComunidad(reader);
    }


    /// <summary>Actualiza los datos de una comunidad, si quien pide la administra.</summary>
    /// <returns>La comunidad actualizada, o null si no existe o es de otro administrador.</returns>
    public async Task<Comunidad?> ActualizarAsync(Guid id, Guid adminId, DatosComunidadRequest datos)
    {
        await using var cmd = _pool.CreateCommand($@"
            UPDATE comunidades
            SET    nombre = @nombre, region = @region, descripcion = @descripcion, foto = @foto,
                   idioma = @idioma, cupo_maximo = @cupo_maximo, politica_pago = @politica_pago,
                   porcentaje_abono = @porcentaje_abono, politica_cancelacion = @politica_cancelacion,
                   updated_at = now()
            WHERE  id = @id AND admin_id = @admin_id
            RETURNING {ColumnasComunidad}");

        cmd.Parameters.AddWithValue("id",       id);
        cmd.Parameters.AddWithValue("admin_id", adminId);
        AsignarDatos(cmd, datos);

        return (await LeerComunidadesAsync(cmd)).FirstOrDefault();
    }


    /// <summary>
    /// Elimina una comunidad junto con sus afiliaciones, actividades y paquetes. Una
    /// comunidad con reservas no se puede borrar: reservas la referencia con
    /// ON DELETE RESTRICT, y ese caso se reporta como EnUso.
    /// </summary>
    public async Task<ResultadoBaja> EliminarAsync(Guid id, Guid adminId)
    {
        try
        {
            await using var cmd = _pool.CreateCommand("DELETE FROM comunidades WHERE id = @id AND admin_id = @admin_id");
            cmd.Parameters.AddWithValue("id",       id);
            cmd.Parameters.AddWithValue("admin_id", adminId);

            return await cmd.ExecuteNonQueryAsync() > 0 ? ResultadoBaja.Exitosa : ResultadoBaja.NoEncontrado;
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return ResultadoBaja.EnUso;
        }
    }


    // -------------------------------------------------------------------------
    // Afiliaciones
    // -------------------------------------------------------------------------

    /// <summary>Afiliaciones de un proveedor, incluidas las rechazadas, de la más reciente a la más antigua.</summary>
    public async Task<List<Afiliacion>> ListarAfiliacionesDeProveedorAsync(Guid proveedorId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasAfiliacion} FROM afiliaciones
            WHERE  proveedor_id = @proveedor_id
            ORDER  BY solicitada_at DESC");
        cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
        return await LeerAfiliacionesAsync(cmd);
    }


    /// <summary>Afiliaciones recibidas por una comunidad, de la más reciente a la más antigua.</summary>
    public async Task<List<Afiliacion>> ListarAfiliacionesDeComunidadAsync(Guid comunidadId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasAfiliacion} FROM afiliaciones
            WHERE  comunidad_id = @comunidad_id
            ORDER  BY solicitada_at DESC");
        cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
        return await LeerAfiliacionesAsync(cmd);
    }


    /// <summary>
    /// Registra la solicitud de un proveedor para afiliarse a una comunidad y avisa a
    /// su administrador.
    ///
    /// Un proveedor tiene a lo sumo una afiliación viva. La regla la impone el índice
    /// único parcial afiliaciones_viva_unica; la lectura previa solo sirve para decir
    /// cuál de los dos casos lo impide.
    /// </summary>
    /// <returns>El desenlace y, si fue exitoso, la afiliación creada.</returns>
    public async Task<(ResultadoSolicitud estado, Afiliacion? afiliacion)> SolicitarAfiliacionAsync(
        Usuario proveedor, Guid comunidadId, string? mensaje)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        // Datos de la comunidad para la notificación
        Guid   adminId;
        string nombreComunidad;
        await using (var cmd = new NpgsqlCommand("SELECT admin_id, nombre FROM comunidades WHERE id = @id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", comunidadId);
            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return (ResultadoSolicitud.ComunidadNoEncontrada, null);

            adminId         = reader.Id("admin_id");
            nombreComunidad = reader.Texto("nombre");
        }

        Afiliacion afiliacion;
        try
        {
            // El SAVEPOINT permite seguir usando la transacción para leer el estado de
            // la afiliación que bloquea, después de que la inserción choque con el índice
            await tx.SaveAsync("alta");

            await using var cmd = new NpgsqlCommand($@"
                INSERT INTO afiliaciones (proveedor_id, comunidad_id, mensaje)
                VALUES (@proveedor_id, @comunidad_id, @mensaje)
                RETURNING {ColumnasAfiliacion}", conexion, tx);

            cmd.Parameters.AddWithValue("proveedor_id", proveedor.Id);
            cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
            cmd.Parameters.AddWithValue("mensaje",      ONull(Limpiar(mensaje)));

            await using var reader = await cmd.ExecuteReaderAsync();
            await reader.ReadAsync();
            afiliacion = MapearAfiliacion(reader);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            await tx.RollbackAsync("alta");

            await using var cmd = new NpgsqlCommand(
                "SELECT estado FROM afiliaciones WHERE proveedor_id = @proveedor_id AND estado <> 'rechazada'", conexion, tx);
            cmd.Parameters.AddWithValue("proveedor_id", proveedor.Id);

            var estado = await cmd.ExecuteScalarAsync() as string;
            return (estado == NombresEnum.ADb(EstadoAfiliacion.Pendiente)
                ? ResultadoSolicitud.YaPendiente
                : ResultadoSolicitud.YaAfiliado, null);
        }

        await NotificarAsync(conexion, tx, adminId, TipoNotificacion.AfiliacionNueva,
            "Nueva solicitud de afiliación",
            $"{proveedor.NombreEmprendimiento ?? proveedor.Nombre} quiere unirse a {nombreComunidad}.",
            "comunidadId", comunidadId);

        await tx.CommitAsync();
        return (ResultadoSolicitud.Exitosa, afiliacion);
    }


    /// <summary>
    /// Aprueba o rechaza una afiliación pendiente y avisa al proveedor. Solo puede
    /// hacerlo el administrador de la comunidad que recibió la solicitud.
    /// </summary>
    /// <param name="id">Afiliación a resolver.</param>
    /// <param name="adminId">Administrador que resuelve.</param>
    /// <param name="estado">Aprobada o Rechazada.</param>
    public async Task<ResultadoResolucion> ResolverAfiliacionAsync(Guid id, Guid adminId, EstadoAfiliacion estado)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid   proveedorId, comunidadId;
        string nombreComunidad, estadoActual;

        await using (var cmd = new NpgsqlCommand(@"
            SELECT a.proveedor_id, a.comunidad_id, a.estado, c.nombre
            FROM   afiliaciones a
            JOIN   comunidades c ON c.id = a.comunidad_id
            WHERE  a.id = @id AND c.admin_id = @admin_id
            FOR UPDATE OF a", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",       id);
            cmd.Parameters.AddWithValue("admin_id", adminId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return ResultadoResolucion.NoEncontrada;

            proveedorId     = reader.Id("proveedor_id");
            comunidadId     = reader.Id("comunidad_id");
            estadoActual    = reader.Texto("estado");
            nombreComunidad = reader.Texto("nombre");
        }

        if (estadoActual != NombresEnum.ADb(EstadoAfiliacion.Pendiente))
            return ResultadoResolucion.YaResuelta;

        await using (var cmd = new NpgsqlCommand(
            "UPDATE afiliaciones SET estado = @estado, resuelta_at = now() WHERE id = @id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",     id);
            cmd.Parameters.AddWithValue("estado", NombresEnum.ADb(estado));
            await cmd.ExecuteNonQueryAsync();
        }

        bool aprobada = estado == EstadoAfiliacion.Aprobada;
        await NotificarAsync(conexion, tx, proveedorId, TipoNotificacion.AfiliacionResuelta,
            aprobada ? "Afiliación aprobada" : "Afiliación rechazada",
            aprobada
                ? $"Ya eres parte de {nombreComunidad}. Puedes publicar actividades."
                : $"Tu solicitud para {nombreComunidad} fue rechazada.",
            "comunidadId", comunidadId);

        await tx.CommitAsync();
        return ResultadoResolucion.Exitosa;
    }


    /// <summary>
    /// Borra la afiliación viva de un proveedor: retira una solicitud pendiente o lo
    /// saca de su comunidad. Sus actividades se conservan.
    /// </summary>
    /// <returns>false si la afiliación no existe o es de otro proveedor.</returns>
    public async Task<bool> AbandonarAfiliacionAsync(Guid id, Guid proveedorId)
    {
        await using var cmd = _pool.CreateCommand("DELETE FROM afiliaciones WHERE id = @id AND proveedor_id = @proveedor_id");
        cmd.Parameters.AddWithValue("id",           id);
        cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
        return await cmd.ExecuteNonQueryAsync() > 0;
    }


    // -------------------------------------------------------------------------
    // Mapeadores
    // -------------------------------------------------------------------------

    // Parámetros que comparten el alta y la edición de una comunidad
    private static void AsignarDatos(NpgsqlCommand cmd, DatosComunidadRequest datos)
    {
        cmd.Parameters.AddWithValue("nombre",               datos.Nombre.Trim());
        cmd.Parameters.AddWithValue("region",               datos.Region.Trim());
        cmd.Parameters.AddWithValue("descripcion",          datos.Descripcion?.Trim() ?? string.Empty);
        cmd.Parameters.AddWithValue("foto",                 datos.Foto?.Trim() ?? string.Empty);
        cmd.Parameters.AddWithValue("idioma",               datos.Idioma?.Trim() ?? string.Empty);
        cmd.Parameters.AddWithValue("cupo_maximo",          datos.CupoMaximo);
        cmd.Parameters.AddWithValue("politica_pago",        NombresEnum.ADb(datos.PoliticaPago!.Value));
        cmd.Parameters.AddWithValue("porcentaje_abono",     datos.PorcentajeAbono);
        cmd.Parameters.AddWithValue("politica_cancelacion", datos.PoliticaCancelacion?.Trim() ?? string.Empty);
    }

    private static async Task<List<Comunidad>> LeerComunidadesAsync(NpgsqlCommand cmd)
    {
        await using var reader = await cmd.ExecuteReaderAsync();
        var comunidades = new List<Comunidad>();
        while (await reader.ReadAsync()) comunidades.Add(MapearComunidad(reader));
        return comunidades;
    }

    private static async Task<List<Afiliacion>> LeerAfiliacionesAsync(NpgsqlCommand cmd)
    {
        await using var reader = await cmd.ExecuteReaderAsync();
        var afiliaciones = new List<Afiliacion>();
        while (await reader.ReadAsync()) afiliaciones.Add(MapearAfiliacion(reader));
        return afiliaciones;
    }

    private static Comunidad MapearComunidad(NpgsqlDataReader r) => new()
    {
        Id                  = r.Id("id"),
        AdminId             = r.Id("admin_id"),
        Nombre              = r.Texto("nombre"),
        Region              = r.Texto("region"),
        Descripcion         = r.Texto("descripcion"),
        Foto                = r.Texto("foto"),
        Idioma              = r.Texto("idioma"),
        CupoMaximo          = r.Entero("cupo_maximo"),
        PoliticaPago        = r.Enum<PoliticaPago>("politica_pago"),
        PorcentajeAbono     = r.Entero("porcentaje_abono"),
        PoliticaCancelacion = r.Texto("politica_cancelacion"),
        CreatedAt           = r.Momento("created_at"),
        UpdatedAt           = r.Momento("updated_at"),
    };

    private static Afiliacion MapearAfiliacion(NpgsqlDataReader r) => new()
    {
        Id           = r.Id("id"),
        ProveedorId  = r.Id("proveedor_id"),
        ComunidadId  = r.Id("comunidad_id"),
        Estado       = r.Enum<EstadoAfiliacion>("estado"),
        Mensaje      = r.TextoONull("mensaje"),
        SolicitadaAt = r.Momento("solicitada_at"),
        ResueltaAt   = r.MomentoONull("resuelta_at"),
    };
}
