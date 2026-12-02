using Npgsql;
using NpgsqlTypes;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Operaciones de base de datos del catálogo: las actividades que publican los
/// proveedores y los paquetes que arma el administrador con ellas.
///
/// Qué actividades ve cada quien se decide aquí, no en el cliente: fuera de su
/// proveedor y del administrador de su comunidad, solo existen las aprobadas.
/// </summary>
public class BaseDatosCatalogo(NpgsqlDataSource pool) : BaseDatos(pool)
{
    private const string ColumnasActividad = @"
        id, proveedor_id, comunidad_id, titulo, descripcion, duracion, precio, fotos,
        categoria, capacidad, estado, nota_revision, created_at, updated_at";

    // Todas las lecturas de paquetes pasan por esta consulta, para que las
    // actividades y las fechas salgan en el mismo orden en el listado, el detalle y
    // la respuesta de una escritura
    private const string SeleccionPaquete = @"
        SELECT p.id, p.comunidad_id, p.titulo, p.descripcion, p.precio, p.cupo, p.fotos,
               p.activo, p.created_at,
               COALESCE((SELECT array_agg(pa.actividad_id ORDER BY pa.orden)
                         FROM   paquetes_actividades pa
                         WHERE  pa.paquete_id = p.id), '{}'::uuid[]) AS actividad_ids,
               COALESCE((SELECT array_agg(pf.fecha ORDER BY pf.fecha)
                         FROM   paquetes_fechas pf
                         WHERE  pf.paquete_id = p.id), '{}'::date[]) AS fechas
        FROM   paquetes p";

    private static readonly string Aprobada   = NombresEnum.ADb(EstadoActividad.Aprobada);
    private static readonly string EnRevision = NombresEnum.ADb(EstadoActividad.EsperandoAprobacion);


    // -------------------------------------------------------------------------
    // Actividades
    // -------------------------------------------------------------------------

    /// <summary>Actividades aprobadas de todas las comunidades. Es el listado público.</summary>
    public async Task<List<Actividad>> ListarActividadesAprobadasAsync()
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasActividad} FROM actividades
            WHERE  estado = @aprobada
            ORDER  BY created_at");
        cmd.Parameters.AddWithValue("aprobada", Aprobada);
        return await LeerActividadesAsync(cmd);
    }


    /// <summary>Actividades de un proveedor, en cualquier estado.</summary>
    public async Task<List<Actividad>> ListarActividadesDeProveedorAsync(Guid proveedorId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasActividad} FROM actividades
            WHERE  proveedor_id = @proveedor_id
            ORDER  BY created_at");
        cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
        return await LeerActividadesAsync(cmd);
    }


    /// <summary>Actividades de una comunidad.</summary>
    /// <param name="comunidadId">Comunidad consultada.</param>
    /// <param name="soloAprobadas">false únicamente cuando quien pregunta administra la comunidad.</param>
    public async Task<List<Actividad>> ListarActividadesDeComunidadAsync(Guid comunidadId, bool soloAprobadas)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasActividad} FROM actividades
            WHERE  comunidad_id = @comunidad_id
              AND  (NOT @solo_aprobadas OR estado = @aprobada)
            ORDER  BY created_at");
        cmd.Parameters.AddWithValue("comunidad_id",   comunidadId);
        cmd.Parameters.AddWithValue("solo_aprobadas", soloAprobadas);
        cmd.Parameters.AddWithValue("aprobada",       Aprobada);
        return await LeerActividadesAsync(cmd);
    }


    /// <summary>
    /// Crea una actividad en la comunidad donde el proveedor está afiliado y avisa a
    /// su administrador. La comunidad sale de la afiliación aprobada, no de la
    /// petición: un proveedor no puede publicar en una comunidad que no lo aceptó.
    /// </summary>
    /// <returns>El desenlace y, si fue exitoso, la actividad en 'esperando_aprobacion'.</returns>
    public async Task<(ResultadoActividad estado, Actividad? actividad)> CrearActividadAsync(
        Guid proveedorId, DatosActividadRequest datos)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid comunidadId, adminId;
        await using (var cmd = new NpgsqlCommand(@"
            SELECT c.id, c.admin_id
            FROM   afiliaciones a
            JOIN   comunidades c ON c.id = a.comunidad_id
            WHERE  a.proveedor_id = @proveedor_id AND a.estado = 'aprobada'", conexion, tx))
        {
            cmd.Parameters.AddWithValue("proveedor_id", proveedorId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return (ResultadoActividad.SinAfiliacion, null);

            comunidadId = reader.Id("id");
            adminId     = reader.Id("admin_id");
        }

        Actividad actividad;
        await using (var cmd = new NpgsqlCommand($@"
            INSERT INTO actividades
                (proveedor_id, comunidad_id, titulo, descripcion, duracion, precio,
                 fotos, categoria, capacidad)
            VALUES
                (@proveedor_id, @comunidad_id, @titulo, @descripcion, @duracion, @precio,
                 @fotos, @categoria, @capacidad)
            RETURNING {ColumnasActividad}", conexion, tx))
        {
            cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
            cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
            cmd.Parameters.AddWithValue("fotos",        Fotos(datos.Fotos));
            AsignarDatos(cmd, datos);

            await using var reader = await cmd.ExecuteReaderAsync();
            await reader.ReadAsync();
            actividad = MapearActividad(reader);
        }

        await NotificarAsync(conexion, tx, adminId, TipoNotificacion.ActividadNueva,
            "Actividad pendiente de aprobación",
            $"\"{actividad.Titulo}\" espera tu revisión.",
            "actividadId", actividad.Id);

        await tx.CommitAsync();
        return (ResultadoActividad.Exitosa, actividad);
    }


    /// <summary>
    /// Edita una actividad del proveedor. Cualquier edición la devuelve a
    /// 'esperando_aprobacion' y avisa al administrador de su comunidad: lo que ve el
    /// turista es siempre algo que el administrador revisó.
    /// </summary>
    /// <returns>La actividad editada, o null si no existe o es de otro proveedor.</returns>
    public async Task<Actividad?> ActualizarActividadAsync(Guid id, Guid proveedorId, DatosActividadRequest datos)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Actividad actividad;
        await using (var cmd = new NpgsqlCommand($@"
            UPDATE actividades
            SET    titulo = @titulo, descripcion = @descripcion, duracion = @duracion,
                   precio = @precio, categoria = @categoria, capacidad = @capacidad,
                   fotos = COALESCE(@fotos, fotos), estado = @en_revision, updated_at = now()
            WHERE  id = @id AND proveedor_id = @proveedor_id
            RETURNING {ColumnasActividad}", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",           id);
            cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
            cmd.Parameters.AddWithValue("en_revision",  EnRevision);
            cmd.Parameters.Add(new NpgsqlParameter("fotos", NpgsqlDbType.Array | NpgsqlDbType.Text)
            {
                Value = datos.Fotos is null ? DBNull.Value : Fotos(datos.Fotos),
            });
            AsignarDatos(cmd, datos);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;
            actividad = MapearActividad(reader);
        }

        var adminId = await AdminDeComunidadAsync(conexion, tx, actividad.ComunidadId);
        await NotificarAsync(conexion, tx, adminId, TipoNotificacion.ActividadNueva,
            "Actividad editada pendiente",
            $"\"{actividad.Titulo}\" fue editada y espera aprobación.",
            "actividadId", actividad.Id);

        await tx.CommitAsync();
        return actividad;
    }


    /// <summary>
    /// Elimina una actividad del proveedor. Los paquetes que la incluían la pierden
    /// (paquetes_actividades tiene ON DELETE CASCADE) y siguen existiendo.
    /// </summary>
    /// <returns>false si la actividad no existe o es de otro proveedor.</returns>
    public async Task<bool> EliminarActividadAsync(Guid id, Guid proveedorId)
    {
        await using var cmd = _pool.CreateCommand("DELETE FROM actividades WHERE id = @id AND proveedor_id = @proveedor_id");
        cmd.Parameters.AddWithValue("id",           id);
        cmd.Parameters.AddWithValue("proveedor_id", proveedorId);
        return await cmd.ExecuteNonQueryAsync() > 0;
    }


    /// <summary>
    /// Aprueba o rechaza una actividad y avisa a su proveedor. Solo puede hacerlo el
    /// administrador de la comunidad de la actividad.
    /// </summary>
    /// <param name="id">Actividad a resolver.</param>
    /// <param name="adminId">Administrador que resuelve.</param>
    /// <param name="estado">Aprobada o Rechazada.</param>
    /// <param name="notaRevision">Motivo, que el proveedor recibe en la notificación de un rechazo.</param>
    /// <returns>La actividad resuelta, o null si no existe o es de otra comunidad.</returns>
    public async Task<Actividad?> ResolverActividadAsync(Guid id, Guid adminId, EstadoActividad estado, string? notaRevision)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        var nota = Limpiar(notaRevision);

        Actividad actividad;
        await using (var cmd = new NpgsqlCommand($@"
            UPDATE actividades
            SET    estado = @estado, nota_revision = @nota_revision, updated_at = now()
            WHERE  id = @id
              AND  comunidad_id IN (SELECT c.id FROM comunidades c WHERE c.admin_id = @admin_id)
            RETURNING {ColumnasActividad}", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",            id);
            cmd.Parameters.AddWithValue("admin_id",      adminId);
            cmd.Parameters.AddWithValue("estado",        NombresEnum.ADb(estado));
            cmd.Parameters.AddWithValue("nota_revision", ONull(nota));

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;
            actividad = MapearActividad(reader);
        }

        bool aprobada = estado == EstadoActividad.Aprobada;
        await NotificarAsync(conexion, tx, actividad.ProveedorId, TipoNotificacion.ActividadResuelta,
            aprobada ? "Actividad aprobada" : "Actividad rechazada",
            aprobada
                ? $"\"{actividad.Titulo}\" ya es visible para los turistas."
                : $"\"{actividad.Titulo}\" fue rechazada{(nota is null ? "." : $": {nota}")}",
            "actividadId", actividad.Id);

        await tx.CommitAsync();
        return actividad;
    }


    // -------------------------------------------------------------------------
    // Paquetes
    // -------------------------------------------------------------------------

    /// <summary>Paquetes en oferta de todas las comunidades. Es el listado público.</summary>
    public async Task<List<PaqueteResponse>> ListarPaquetesAsync()
    {
        await using var cmd = _pool.CreateCommand($"{SeleccionPaquete} WHERE p.activo ORDER BY p.created_at");
        return await LeerPaquetesAsync(cmd);
    }


    /// <summary>Paquetes en oferta de una comunidad.</summary>
    public async Task<List<PaqueteResponse>> ListarPaquetesDeComunidadAsync(Guid comunidadId)
    {
        await using var cmd = _pool.CreateCommand(
            $"{SeleccionPaquete} WHERE p.activo AND p.comunidad_id = @comunidad_id ORDER BY p.created_at");
        cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
        return await LeerPaquetesAsync(cmd);
    }


    /// <summary>
    /// Busca un paquete por su id. Devuelve también los retirados, con Activo en
    /// false: una reserva hecha antes del retiro tiene que poder mostrar qué se reservó.
    /// </summary>
    /// <returns>El paquete, o null si no existe.</returns>
    public async Task<PaqueteResponse?> ObtenerPaqueteAsync(Guid id)
    {
        await using var cmd = _pool.CreateCommand($"{SeleccionPaquete} WHERE p.id = @id");
        cmd.Parameters.AddWithValue("id", id);
        return (await LeerPaquetesAsync(cmd)).FirstOrDefault();
    }


    /// <summary>Cupo de un paquete en oferta para una fecha.</summary>
    /// <returns>La disponibilidad, o null si el paquete no existe o está retirado.</returns>
    public async Task<DisponibilidadResponse?> ObtenerDisponibilidadAsync(Guid paqueteId, DateOnly fecha)
    {
        await using var cmd = _pool.CreateCommand(@"
            SELECT p.cupo,
                   COALESCE((SELECT sum(r.personas)
                             FROM   reservas r
                             WHERE  r.paquete_id = p.id AND r.fecha = @fecha AND r.estado = 'confirmada'), 0)::integer AS reservado
            FROM   paquetes p
            WHERE  p.id = @id AND p.activo");

        cmd.Parameters.AddWithValue("id",    paqueteId);
        cmd.Parameters.AddWithValue("fecha", fecha);

        await using var reader = await cmd.ExecuteReaderAsync();
        if (!await reader.ReadAsync()) return null;

        int cupo      = reader.Entero("cupo");
        int reservado = reader.Entero("reservado");

        return new DisponibilidadResponse
        {
            Fecha      = fecha,
            Cupo       = cupo,
            Reservado  = reservado,
            Disponible = Math.Max(0, cupo - reservado),
        };
    }


    /// <summary>Crea un paquete en la comunidad del administrador.</summary>
    /// <returns>El desenlace y, si fue exitoso, el paquete creado.</returns>
    public Task<(ResultadoPaquete estado, PaqueteResponse? paquete)> CrearPaqueteAsync(Guid adminId, DatosPaqueteRequest datos) =>
        GuardarPaqueteAsync(null, adminId, datos);


    /// <summary>Edita un paquete en oferta de la comunidad del administrador.</summary>
    /// <returns>El desenlace y, si fue exitoso, el paquete editado.</returns>
    public Task<(ResultadoPaquete estado, PaqueteResponse? paquete)> ActualizarPaqueteAsync(Guid id, Guid adminId, DatosPaqueteRequest datos) =>
        GuardarPaqueteAsync(id, adminId, datos);


    /// <summary>
    /// Retira un paquete de la oferta. No borra la fila: las reservas la referencian,
    /// y deben seguir diciendo qué se reservó.
    /// </summary>
    /// <returns>false si el paquete no existe, ya estaba retirado o es de otra comunidad.</returns>
    public async Task<bool> RetirarPaqueteAsync(Guid id, Guid adminId)
    {
        await using var cmd = _pool.CreateCommand(@"
            UPDATE paquetes
            SET    activo = false, updated_at = now()
            WHERE  id = @id AND activo
              AND  comunidad_id IN (SELECT c.id FROM comunidades c WHERE c.admin_id = @admin_id)");
        cmd.Parameters.AddWithValue("id",       id);
        cmd.Parameters.AddWithValue("admin_id", adminId);
        return await cmd.ExecuteNonQueryAsync() > 0;
    }


    // Alta (id null) y edición de un paquete comparten las reglas: el cupo no supera el
    // máximo de la comunidad y las actividades son de la comunidad. Una actividad que
    // se agrega tiene que estar aprobada; una que el paquete ya tenía se conserva
    // aunque haya vuelto a revisión, para que editar el precio de un paquete no le
    // quite una actividad que su proveedor corrigió y espera aprobación.
    private async Task<(ResultadoPaquete estado, PaqueteResponse? paquete)> GuardarPaqueteAsync(
        Guid? id, Guid adminId, DatosPaqueteRequest datos)
    {
        var actividadIds = datos.ActividadIds.Distinct().ToArray();
        var fechas       = datos.Fechas.Distinct().ToArray();

        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid comunidadId;
        int  cupoMaximo;
        await using (var cmd = new NpgsqlCommand(
            "SELECT id, cupo_maximo FROM comunidades WHERE admin_id = @admin_id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("admin_id", adminId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return (ResultadoPaquete.SinComunidad, null);

            comunidadId = reader.Id("id");
            cupoMaximo  = reader.Entero("cupo_maximo");
        }

        if (id is not null)
        {
            // El bloqueo de la fila serializa esta edición con las reservas del paquete
            await using var cmd = new NpgsqlCommand(
                "SELECT 1 FROM paquetes WHERE id = @id AND comunidad_id = @comunidad_id AND activo FOR UPDATE", conexion, tx);
            cmd.Parameters.AddWithValue("id",           id.Value);
            cmd.Parameters.AddWithValue("comunidad_id", comunidadId);

            if (await cmd.ExecuteScalarAsync() is null) return (ResultadoPaquete.NoEncontrado, null);
        }

        if (datos.Cupo > cupoMaximo) return (ResultadoPaquete.CupoExcedido, null);

        await using (var cmd = new NpgsqlCommand(@"
            SELECT count(*)
            FROM   actividades a
            WHERE  a.id = ANY(@ids)
              AND  a.comunidad_id = @comunidad_id
              AND  (a.estado = @aprobada
                    OR EXISTS (SELECT 1 FROM paquetes_actividades pa
                               WHERE  pa.paquete_id = @paquete_id AND pa.actividad_id = a.id))", conexion, tx))
        {
            cmd.Parameters.AddWithValue("ids",          actividadIds);
            cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
            cmd.Parameters.AddWithValue("aprobada",     Aprobada);
            cmd.Parameters.Add(new NpgsqlParameter("paquete_id", NpgsqlDbType.Uuid) { Value = ONull(id) });

            if ((long)(await cmd.ExecuteScalarAsync())! != actividadIds.Length)
                return (ResultadoPaquete.ActividadesInvalidas, null);
        }

        Guid paqueteId;
        await using (var cmd = new NpgsqlCommand(id is null
            ? @"INSERT INTO paquetes (comunidad_id, titulo, descripcion, precio, cupo, fotos)
                VALUES (@comunidad_id, @titulo, @descripcion, @precio, @cupo, @fotos)
                RETURNING id"
            : @"UPDATE paquetes
                SET    titulo = @titulo, descripcion = @descripcion, precio = @precio, cupo = @cupo,
                       fotos = @fotos, updated_at = now()
                WHERE  id = @id
                RETURNING id", conexion, tx))
        {
            if (id is null) cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
            else            cmd.Parameters.AddWithValue("id", id.Value);

            cmd.Parameters.AddWithValue("titulo",      datos.Titulo.Trim());
            cmd.Parameters.AddWithValue("descripcion", datos.Descripcion?.Trim() ?? string.Empty);
            cmd.Parameters.AddWithValue("precio",      datos.Precio);
            cmd.Parameters.AddWithValue("cupo",        datos.Cupo);
            cmd.Parameters.AddWithValue("fotos",       Fotos(datos.Fotos));

            paqueteId = (Guid)(await cmd.ExecuteScalarAsync())!;
        }

        // Actividades y fechas se reemplazan enteras: el cuerpo de la petición es el
        // estado completo del paquete, no una lista de cambios
        await using (var cmd = new NpgsqlCommand(@"
            DELETE FROM paquetes_actividades WHERE paquete_id = @id;
            DELETE FROM paquetes_fechas      WHERE paquete_id = @id;

            INSERT INTO paquetes_actividades (paquete_id, actividad_id, orden)
            SELECT @id, a.actividad_id, a.orden::integer
            FROM   unnest(@ids) WITH ORDINALITY AS a (actividad_id, orden);

            INSERT INTO paquetes_fechas (paquete_id, fecha)
            SELECT @id, f FROM unnest(@fechas) AS f;", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",     paqueteId);
            cmd.Parameters.AddWithValue("ids",    actividadIds);
            cmd.Parameters.AddWithValue("fechas", fechas);
            await cmd.ExecuteNonQueryAsync();
        }

        PaqueteResponse paquete;
        await using (var cmd = new NpgsqlCommand($"{SeleccionPaquete} WHERE p.id = @id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", paqueteId);
            paquete = (await LeerPaquetesAsync(cmd)).Single();
        }

        await tx.CommitAsync();
        return (ResultadoPaquete.Exitoso, paquete);
    }


    // -------------------------------------------------------------------------
    // Mapeadores
    // -------------------------------------------------------------------------

    // Parámetros que comparten el alta y la edición de una actividad
    private static void AsignarDatos(NpgsqlCommand cmd, DatosActividadRequest datos)
    {
        cmd.Parameters.AddWithValue("titulo",      datos.Titulo.Trim());
        cmd.Parameters.AddWithValue("descripcion", datos.Descripcion.Trim());
        cmd.Parameters.AddWithValue("duracion",    datos.Duracion?.Trim() ?? string.Empty);
        cmd.Parameters.AddWithValue("precio",      datos.Precio);
        cmd.Parameters.AddWithValue("categoria",   NombresEnum.ADb(datos.Categoria!.Value));
        cmd.Parameters.AddWithValue("capacidad",   datos.Capacidad);
    }

    // Las fotos en blanco se descartan
    private static string[] Fotos(List<string>? fotos) =>
        fotos is null ? [] : fotos.Where(f => !string.IsNullOrWhiteSpace(f)).Select(f => f.Trim()).ToArray();

    private static async Task<Guid> AdminDeComunidadAsync(NpgsqlConnection conexion, NpgsqlTransaction tx, Guid comunidadId)
    {
        await using var cmd = new NpgsqlCommand("SELECT admin_id FROM comunidades WHERE id = @id", conexion, tx);
        cmd.Parameters.AddWithValue("id", comunidadId);
        return (Guid)(await cmd.ExecuteScalarAsync())!;
    }

    private static async Task<List<Actividad>> LeerActividadesAsync(NpgsqlCommand cmd)
    {
        await using var reader = await cmd.ExecuteReaderAsync();
        var actividades = new List<Actividad>();
        while (await reader.ReadAsync()) actividades.Add(MapearActividad(reader));
        return actividades;
    }

    private static async Task<List<PaqueteResponse>> LeerPaquetesAsync(NpgsqlCommand cmd)
    {
        await using var reader = await cmd.ExecuteReaderAsync();
        var paquetes = new List<PaqueteResponse>();

        while (await reader.ReadAsync())
        {
            paquetes.Add(new PaqueteResponse
            {
                Id           = reader.Id("id"),
                ComunidadId  = reader.Id("comunidad_id"),
                Titulo       = reader.Texto("titulo"),
                Descripcion  = reader.Texto("descripcion"),
                ActividadIds = [.. reader.GetFieldValue<Guid[]>(reader.GetOrdinal("actividad_ids"))],
                Fechas       = [.. reader.GetFieldValue<DateOnly[]>(reader.GetOrdinal("fechas"))],
                Precio       = reader.Numero("precio"),
                Cupo         = reader.Entero("cupo"),
                Fotos        = reader.Textos("fotos"),
                Activo       = reader.Booleano("activo"),
                CreatedAt    = reader.Momento("created_at"),
            });
        }

        return paquetes;
    }

    private static Actividad MapearActividad(NpgsqlDataReader r) => new()
    {
        Id           = r.Id("id"),
        ProveedorId  = r.Id("proveedor_id"),
        ComunidadId  = r.Id("comunidad_id"),
        Titulo       = r.Texto("titulo"),
        Descripcion  = r.Texto("descripcion"),
        Duracion     = r.Texto("duracion"),
        Precio       = r.Numero("precio"),
        Fotos        = r.Textos("fotos"),
        Categoria    = r.Enum<CategoriaActividad>("categoria"),
        Capacidad    = r.Entero("capacidad"),
        Estado       = r.Enum<EstadoActividad>("estado"),
        NotaRevision = r.TextoONull("nota_revision"),
        CreatedAt    = r.Momento("created_at"),
        UpdatedAt    = r.Momento("updated_at"),
    };
}
