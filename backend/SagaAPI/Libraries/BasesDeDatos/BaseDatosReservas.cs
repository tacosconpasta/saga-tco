using System.Globalization;
using Npgsql;
using SagaAPI.Libraries.Pagos;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Operaciones de base de datos de las reservas y de todo lo que cuelga de ellas:
/// el pago, el reembolso, la mensajería, la agenda y los ingresos.
///
/// Es dueña de todo lo que se cobra. El total y el cargo se calculan aquí, con el
/// precio del paquete y la política de la comunidad leídos en la misma transacción;
/// el cliente nunca envía un monto. El cobro lo decide la pasarela de pagos, y de la
/// tarjeta solo se guarda lo que ella devuelve.
///
/// Una reserva la ven dos personas: el turista que la hizo y el administrador de su
/// comunidad. El fragmento PuedeVer aplica esa regla en cada lectura, de modo que una
/// reserva ajena se comporta igual que una que no existe.
/// </summary>
public class BaseDatosReservas(NpgsqlDataSource pool, PasarelaSimulada pasarela) : BaseDatos(pool)
{
    private const string ColumnasReserva = @"
        r.id, r.turista_id, r.paquete_id, r.comunidad_id, r.fecha, r.personas, r.estado,
        r.monto_total, r.nombre_contacto, r.telefono_contacto, r.notas, r.titulo_cancelacion,
        r.motivo_cancelacion, r.created_at, r.updated_at, r.cancelada_at";

    private const string PuedeVer = @"
        (r.turista_id = @usuario_id
         OR EXISTS (SELECT 1 FROM comunidades c WHERE c.id = r.comunidad_id AND c.admin_id = @usuario_id))";

    // Largo del extracto del mensaje que lleva la notificación a la contraparte
    private const int LargoExtracto = 60;


    // -------------------------------------------------------------------------
    // Lecturas
    // -------------------------------------------------------------------------

    /// <summary>Reservas de un turista, de la más reciente a la más antigua.</summary>
    public async Task<List<Reserva>> ListarDeTuristaAsync(Guid turistaId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasReserva} FROM reservas r
            WHERE  r.turista_id = @turista_id
            ORDER  BY r.created_at DESC");
        cmd.Parameters.AddWithValue("turista_id", turistaId);
        return await LeerReservasAsync(cmd);
    }


    /// <summary>Reservas de una comunidad, de la más reciente a la más antigua.</summary>
    public async Task<List<Reserva>> ListarDeComunidadAsync(Guid comunidadId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasReserva} FROM reservas r
            WHERE  r.comunidad_id = @comunidad_id
            ORDER  BY r.created_at DESC");
        cmd.Parameters.AddWithValue("comunidad_id", comunidadId);
        return await LeerReservasAsync(cmd);
    }


    /// <summary>Busca una reserva que el usuario pueda ver.</summary>
    /// <returns>La reserva, o null si no existe o no es suya ni de su comunidad.</returns>
    public async Task<Reserva?> ObtenerAsync(Guid id, Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT {ColumnasReserva} FROM reservas r
            WHERE  r.id = @id AND {PuedeVer}");
        cmd.Parameters.AddWithValue("id",         id);
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);
        return (await LeerReservasAsync(cmd)).FirstOrDefault();
    }


    /// <summary>Pago de una reserva que el usuario pueda ver.</summary>
    /// <returns>El pago, o null si la reserva no existe, no es visible o no tiene pago.</returns>
    public async Task<Pago?> ObtenerPagoAsync(Guid reservaId, Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT pg.id, pg.reserva_id, pg.monto, pg.moneda, pg.metodo, pg.estado, pg.tipo,
                   pg.transaccion_id, pg.codigo_autorizacion, pg.marca_tarjeta, pg.ultimos_4,
                   pg.created_at
            FROM   pagos pg
            JOIN   reservas r ON r.id = pg.reserva_id
            WHERE  pg.reserva_id = @reserva_id AND {PuedeVer}");
        cmd.Parameters.AddWithValue("reserva_id", reservaId);
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);

        await using var reader = await cmd.ExecuteReaderAsync();
        if (!await reader.ReadAsync()) return null;

        return new Pago
        {
            Id                 = reader.Id("id"),
            ReservaId          = reader.Id("reserva_id"),
            Monto              = reader.Numero("monto"),
            Moneda             = reader.Texto("moneda"),
            Metodo             = reader.Texto("metodo"),
            Estado             = reader.Enum<EstadoPago>("estado"),
            Tipo               = reader.Enum<TipoPago>("tipo"),
            TransaccionId      = reader.Texto("transaccion_id"),
            CodigoAutorizacion = reader.Texto("codigo_autorizacion"),
            MarcaTarjeta       = reader.Enum<MarcaTarjeta>("marca_tarjeta"),
            Ultimos4           = reader.Texto("ultimos_4"),
            CreatedAt          = reader.Momento("created_at"),
        };
    }


    /// <summary>Reembolso de una reserva que el usuario pueda ver.</summary>
    /// <returns>El reembolso, o null si la reserva no existe, no es visible o no fue reembolsada.</returns>
    public async Task<Reembolso?> ObtenerReembolsoAsync(Guid reservaId, Guid usuarioId)
    {
        await using var cmd = _pool.CreateCommand($@"
            SELECT rb.id, rb.pago_id, rb.reserva_id, rb.monto, rb.estado, rb.motivo, rb.created_at
            FROM   reembolsos rb
            JOIN   reservas r ON r.id = rb.reserva_id
            WHERE  rb.reserva_id = @reserva_id AND {PuedeVer}");
        cmd.Parameters.AddWithValue("reserva_id", reservaId);
        cmd.Parameters.AddWithValue("usuario_id", usuarioId);

        await using var reader = await cmd.ExecuteReaderAsync();
        if (!await reader.ReadAsync()) return null;

        return new Reembolso
        {
            Id        = reader.Id("id"),
            PagoId    = reader.Id("pago_id"),
            ReservaId = reader.Id("reserva_id"),
            Monto     = reader.Numero("monto"),
            Estado    = reader.Enum<EstadoReembolso>("estado"),
            Motivo    = reader.Texto("motivo"),
            CreatedAt = reader.Momento("created_at"),
        };
    }


    /// <summary>
    /// Días ocupados del calendario de quien pregunta, a partir de las reservas
    /// confirmadas. Para un administrador son todas las de su comunidad; para un
    /// proveedor, las de los paquetes que incluyen alguna actividad suya en la
    /// comunidad donde está afiliado.
    /// </summary>
    /// <param name="usuario">Administrador o proveedor autenticado.</param>
    public async Task<List<EventoAgendaResponse>> ObtenerAgendaAsync(Usuario usuario)
    {
        string alcance = usuario.Rol == Rol.Admin
            ? "EXISTS (SELECT 1 FROM comunidades c WHERE c.id = r.comunidad_id AND c.admin_id = @usuario_id)"
            : @"EXISTS (SELECT 1 FROM afiliaciones af
                        WHERE  af.proveedor_id = @usuario_id AND af.comunidad_id = r.comunidad_id
                          AND  af.estado = 'aprobada')
                AND EXISTS (SELECT 1 FROM paquetes_actividades pa
                            JOIN   actividades a ON a.id = pa.actividad_id
                            WHERE  pa.paquete_id = r.paquete_id AND a.proveedor_id = @usuario_id)";

        await using var cmd = _pool.CreateCommand($@"
            SELECT r.fecha, p.titulo, split_part(u.nombre, ' ', 1) AS turista, r.personas
            FROM   reservas r
            JOIN   paquetes p ON p.id = r.paquete_id
            JOIN   usuarios u ON u.id = r.turista_id
            WHERE  r.estado = 'confirmada' AND {alcance}
            ORDER  BY r.fecha, r.created_at");
        cmd.Parameters.AddWithValue("usuario_id", usuario.Id);

        await using var reader = await cmd.ExecuteReaderAsync();
        var agenda = new List<EventoAgendaResponse>();

        while (await reader.ReadAsync())
        {
            agenda.Add(new EventoAgendaResponse
            {
                Fecha    = reader.Dia("fecha"),
                Titulo   = reader.Texto("titulo"),
                Turista  = reader.Texto("turista"),
                Personas = reader.Entero("personas"),
            });
        }

        return agenda;
    }


    /// <summary>Suma de los pagos completados de las reservas de una comunidad.</summary>
    public async Task<IngresosResponse> ObtenerIngresosAsync(Guid comunidadId)
    {
        await using var cmd = _pool.CreateCommand(@"
            SELECT COALESCE(sum(pg.monto), 0)
            FROM   pagos pg
            JOIN   reservas r ON r.id = pg.reserva_id
            WHERE  r.comunidad_id = @comunidad_id AND pg.estado = 'completado'");
        cmd.Parameters.AddWithValue("comunidad_id", comunidadId);

        return new IngresosResponse { Total = (float)(decimal)(await cmd.ExecuteScalarAsync())! };
    }


    // -------------------------------------------------------------------------
    // Reserva y pago
    // -------------------------------------------------------------------------

    /// <summary>
    /// Cobra el cargo en la pasarela de pagos y, si lo aprueba, crea la reserva
    /// confirmada con su pago y avisa al turista y al administrador. Un cobro
    /// rechazado no deja reserva ni pago.
    ///
    /// La transacción bloquea la fila del paquete (FOR UPDATE), de modo que dos
    /// reservas simultáneas del mismo paquete se aplican una después de la otra y la
    /// segunda ve el cupo que dejó la primera.
    /// </summary>
    /// <param name="turista">Turista autenticado.</param>
    /// <param name="request">Datos ya validados por el controlador.</param>
    /// <returns>
    /// El desenlace; la reserva si fue exitoso; cuando el desenlace es SinCupo, las
    /// personas que todavía caben en esa fecha; y, cuando es PagoRechazado, el motivo
    /// que dio la pasarela.
    /// </returns>
    public async Task<(ResultadoReserva estado, Reserva? reserva, int disponible, string? motivoRechazo)> CrearAsync(
        Usuario turista, CrearReservaRequest request)
    {
        var paqueteId = request.PaqueteId!.Value;
        var fecha     = request.Fecha!.Value;
        var tipoPago  = request.TipoPago!.Value;

        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid         comunidadId, adminId;
        string       titulo;
        decimal      precio;
        int          cupo, porcentajeAbono;
        PoliticaPago politica;

        await using (var cmd = new NpgsqlCommand(@"
            SELECT p.comunidad_id, p.titulo, p.precio, p.cupo,
                   c.admin_id, c.politica_pago, c.porcentaje_abono
            FROM   paquetes p
            JOIN   comunidades c ON c.id = p.comunidad_id
            WHERE  p.id = @id AND p.activo
            FOR UPDATE OF p", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id", paqueteId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return (ResultadoReserva.PaqueteNoEncontrado, null, 0, null);

            comunidadId     = reader.Id("comunidad_id");
            adminId         = reader.Id("admin_id");
            titulo          = reader.Texto("titulo");
            precio          = reader.GetDecimal(reader.GetOrdinal("precio"));
            cupo            = reader.Entero("cupo");
            politica        = reader.Enum<PoliticaPago>("politica_pago");
            porcentajeAbono = reader.Entero("porcentaje_abono");
        }

        // Fecha ofrecida por el paquete y cupo ocupado en ella
        int reservado;
        await using (var cmd = new NpgsqlCommand(@"
            SELECT EXISTS (SELECT 1 FROM paquetes_fechas WHERE paquete_id = @id AND fecha = @fecha) AS ofrecida,
                   COALESCE((SELECT sum(personas) FROM reservas
                             WHERE  paquete_id = @id AND fecha = @fecha AND estado = 'confirmada'), 0)::integer AS reservado",
            conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",    paqueteId);
            cmd.Parameters.AddWithValue("fecha", fecha);

            await using var reader = await cmd.ExecuteReaderAsync();
            await reader.ReadAsync();

            if (!reader.Booleano("ofrecida")) return (ResultadoReserva.FechaNoDisponible, null, 0, null);
            reservado = reader.Entero("reservado");
        }

        int disponible = Math.Max(0, cupo - reservado);
        if (request.Personas > disponible) return (ResultadoReserva.SinCupo, null, disponible, null);

        if (tipoPago == TipoPago.Anticipado && politica != PoliticaPago.Anticipado)
            return (ResultadoReserva.ModalidadNoPermitida, null, 0, null);

        decimal total = precio * request.Personas;
        decimal cargo = tipoPago == TipoPago.Anticipado
            ? Math.Round(total * porcentajeAbono / 100m, 2, MidpointRounding.AwayFromZero)
            : total;

        // El cobro ocurre con el cupo ya verificado y antes de escribir: un rechazo
        // sale de aquí sin dejar nada. La pasarela responde dentro del proceso, así
        // que el bloqueo del paquete no espera a ningún servicio externo.
        var cobro = pasarela.Cobrar(cargo, request.Tarjeta!);
        if (!cobro.Aprobado) return (ResultadoReserva.PagoRechazado, null, 0, cobro.MotivoRechazo);

        Reserva reserva;
        await using (var cmd = new NpgsqlCommand($@"
            INSERT INTO reservas AS r
                (turista_id, paquete_id, comunidad_id, fecha, personas, monto_total,
                 nombre_contacto, telefono_contacto, notas)
            VALUES
                (@turista_id, @paquete_id, @comunidad_id, @fecha, @personas, @monto_total,
                 @nombre_contacto, @telefono_contacto, @notas)
            RETURNING {ColumnasReserva}", conexion, tx))
        {
            cmd.Parameters.AddWithValue("turista_id",        turista.Id);
            cmd.Parameters.AddWithValue("paquete_id",        paqueteId);
            cmd.Parameters.AddWithValue("comunidad_id",      comunidadId);
            cmd.Parameters.AddWithValue("fecha",             fecha);
            cmd.Parameters.AddWithValue("personas",          request.Personas);
            cmd.Parameters.AddWithValue("monto_total",       total);
            cmd.Parameters.AddWithValue("nombre_contacto",   request.NombreContacto.Trim());
            cmd.Parameters.AddWithValue("telefono_contacto", request.TelefonoContacto.Trim());
            cmd.Parameters.AddWithValue("notas",             ONull(Limpiar(request.Notas)));

            reserva = (await LeerReservasAsync(cmd)).Single();
        }

        await using (var cmd = new NpgsqlCommand(@"
            INSERT INTO pagos
                (reserva_id, monto, moneda, metodo, estado, tipo,
                 transaccion_id, codigo_autorizacion, marca_tarjeta, ultimos_4)
            VALUES
                (@reserva_id, @monto, @moneda, @metodo, 'completado', @tipo,
                 @transaccion_id, @codigo_autorizacion, @marca_tarjeta, @ultimos_4)", conexion, tx))
        {
            cmd.Parameters.AddWithValue("reserva_id",          reserva.Id);
            cmd.Parameters.AddWithValue("monto",               cargo);
            cmd.Parameters.AddWithValue("moneda",              cobro.Moneda);
            cmd.Parameters.AddWithValue("metodo",              $"Tarjeta •••• {cobro.Ultimos4}");
            cmd.Parameters.AddWithValue("tipo",                NombresEnum.ADb(tipoPago));
            cmd.Parameters.AddWithValue("transaccion_id",      cobro.TransaccionId);
            cmd.Parameters.AddWithValue("codigo_autorizacion", cobro.CodigoAutorizacion);
            cmd.Parameters.AddWithValue("marca_tarjeta",       NombresEnum.ADb(cobro.Marca));
            cmd.Parameters.AddWithValue("ultimos_4",           cobro.Ultimos4);
            await cmd.ExecuteNonQueryAsync();
        }

        await NotificarAsync(conexion, tx, turista.Id, TipoNotificacion.ReservaConfirmada,
            "Reserva confirmada",
            $"Tu reserva para \"{titulo}\" está confirmada.",
            "reservaId", reserva.Id);

        await NotificarAsync(conexion, tx, adminId, TipoNotificacion.ReservaConfirmada,
            "Nueva reserva",
            $"{turista.Nombre} reservó \"{titulo}\" ({request.Personas} pers.).",
            "reservaId", reserva.Id);

        await tx.CommitAsync();
        return (ResultadoReserva.Exitosa, reserva, 0, null);
    }


    /// <summary>
    /// Cancela una reserva confirmada: la pasa a 'cancelada', marca su pago como
    /// reembolsado, registra el reembolso por el monto pagado y avisa al turista,
    /// todo en una transacción. El cupo se libera solo, porque la disponibilidad
    /// cuenta únicamente reservas confirmadas.
    /// </summary>
    /// <param name="id">Reserva a cancelar.</param>
    /// <param name="adminId">Administrador de la comunidad de la reserva.</param>
    /// <param name="titulo">Título de la cancelación.</param>
    /// <param name="motivo">Motivo, que también queda en el reembolso.</param>
    public async Task<ResultadoCancelacion> CancelarAsync(Guid id, Guid adminId, string titulo, string motivo)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid   turistaId;
        string estado, tituloPaquete;

        await using (var cmd = new NpgsqlCommand(@"
            SELECT r.turista_id, r.estado, p.titulo
            FROM   reservas r
            JOIN   comunidades c ON c.id = r.comunidad_id
            JOIN   paquetes p    ON p.id = r.paquete_id
            WHERE  r.id = @id AND c.admin_id = @admin_id
            FOR UPDATE OF r", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",       id);
            cmd.Parameters.AddWithValue("admin_id", adminId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return ResultadoCancelacion.NoEncontrada;

            turistaId     = reader.Id("turista_id");
            estado        = reader.Texto("estado");
            tituloPaquete = reader.Texto("titulo");
        }

        if (estado != NombresEnum.ADb(EstadoReserva.Confirmada))
            return ResultadoCancelacion.NoCancelable;

        await using (var cmd = new NpgsqlCommand(@"
            UPDATE reservas
            SET    estado = 'cancelada', titulo_cancelacion = @titulo, motivo_cancelacion = @motivo,
                   cancelada_at = now(), updated_at = now()
            WHERE  id = @id", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",     id);
            cmd.Parameters.AddWithValue("titulo", titulo);
            cmd.Parameters.AddWithValue("motivo", motivo);
            await cmd.ExecuteNonQueryAsync();
        }

        // El reembolso sale del pago original: mismo monto, y solo si hubo pago
        decimal? reembolsado = null;
        await using (var cmd = new NpgsqlCommand(@"
            WITH pago AS (
                UPDATE pagos SET estado = 'reembolsado'
                WHERE  reserva_id = @id
                RETURNING id, reserva_id, monto
            )
            INSERT INTO reembolsos (pago_id, reserva_id, monto, motivo)
            SELECT id, reserva_id, monto, @motivo FROM pago
            RETURNING monto", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",     id);
            cmd.Parameters.AddWithValue("motivo", motivo);

            if (await cmd.ExecuteScalarAsync() is decimal monto) reembolsado = monto;
        }

        string avisoReembolso = reembolsado is null
            ? string.Empty
            : $"Se emitió un reembolso de ${reembolsado.Value.ToString("0.##", CultureInfo.InvariantCulture)}. ";

        await NotificarAsync(conexion, tx, turistaId, TipoNotificacion.ReservaCancelada,
            $"Reserva cancelada: {titulo}",
            $"Tu reserva de \"{tituloPaquete}\" fue cancelada. {avisoReembolso}Motivo: {motivo}",
            "reservaId", id);

        await tx.CommitAsync();
        return ResultadoCancelacion.Exitosa;
    }


    // -------------------------------------------------------------------------
    // Mensajería
    // -------------------------------------------------------------------------

    /// <summary>Mensajes del hilo de una reserva, en orden cronológico.</summary>
    /// <returns>Los mensajes, o null si la reserva no existe o el usuario no participa en ella.</returns>
    public async Task<List<Mensaje>?> ListarMensajesAsync(Guid reservaId, Guid usuarioId)
    {
        if (await ObtenerAsync(reservaId, usuarioId) is null) return null;

        await using var cmd = _pool.CreateCommand(@"
            SELECT id, reserva_id, autor_id, cuerpo, created_at
            FROM   mensajes
            WHERE  reserva_id = @reserva_id
            ORDER  BY created_at, id");
        cmd.Parameters.AddWithValue("reserva_id", reservaId);

        await using var reader = await cmd.ExecuteReaderAsync();
        var mensajes = new List<Mensaje>();
        while (await reader.ReadAsync()) mensajes.Add(MapearMensaje(reader));
        return mensajes;
    }


    /// <summary>
    /// Agrega un mensaje al hilo de una reserva y avisa a la contraparte: al
    /// administrador de la comunidad si escribe el turista, y al turista si escribe
    /// el administrador.
    /// </summary>
    /// <param name="reservaId">Reserva a la que pertenece el hilo.</param>
    /// <param name="autor">Usuario autenticado.</param>
    /// <param name="cuerpo">Texto del mensaje, no vacío.</param>
    /// <returns>El mensaje creado, o null si la reserva no existe o el usuario no participa en ella.</returns>
    public async Task<Mensaje?> EnviarMensajeAsync(Guid reservaId, Usuario autor, string cuerpo)
    {
        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Guid turistaId, adminId;
        await using (var cmd = new NpgsqlCommand(@"
            SELECT r.turista_id, c.admin_id
            FROM   reservas r
            JOIN   comunidades c ON c.id = r.comunidad_id
            WHERE  r.id = @id AND (r.turista_id = @usuario_id OR c.admin_id = @usuario_id)", conexion, tx))
        {
            cmd.Parameters.AddWithValue("id",         reservaId);
            cmd.Parameters.AddWithValue("usuario_id", autor.Id);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;

            turistaId = reader.Id("turista_id");
            adminId   = reader.Id("admin_id");
        }

        Mensaje mensaje;
        await using (var cmd = new NpgsqlCommand(@"
            INSERT INTO mensajes (reserva_id, autor_id, cuerpo)
            VALUES (@reserva_id, @autor_id, @cuerpo)
            RETURNING id, reserva_id, autor_id, cuerpo, created_at", conexion, tx))
        {
            cmd.Parameters.AddWithValue("reserva_id", reservaId);
            cmd.Parameters.AddWithValue("autor_id",   autor.Id);
            cmd.Parameters.AddWithValue("cuerpo",     cuerpo);

            await using var reader = await cmd.ExecuteReaderAsync();
            await reader.ReadAsync();
            mensaje = MapearMensaje(reader);
        }

        var destinatario = autor.Id == turistaId ? adminId : turistaId;
        if (destinatario != autor.Id)
        {
            string extracto = cuerpo.Length <= LargoExtracto ? cuerpo : cuerpo[..LargoExtracto];
            await NotificarAsync(conexion, tx, destinatario, TipoNotificacion.MensajeNuevo,
                "Nuevo mensaje", $"{autor.Nombre}: {extracto}", "reservaId", reservaId);
        }

        await tx.CommitAsync();
        return mensaje;
    }


    // -------------------------------------------------------------------------
    // Mapeadores
    // -------------------------------------------------------------------------

    private static async Task<List<Reserva>> LeerReservasAsync(NpgsqlCommand cmd)
    {
        await using var reader = await cmd.ExecuteReaderAsync();
        var reservas = new List<Reserva>();

        while (await reader.ReadAsync())
        {
            reservas.Add(new Reserva
            {
                Id                = reader.Id("id"),
                TuristaId         = reader.Id("turista_id"),
                PaqueteId         = reader.Id("paquete_id"),
                ComunidadId       = reader.Id("comunidad_id"),
                Fecha             = reader.Dia("fecha"),
                Personas          = reader.Entero("personas"),
                Estado            = reader.Enum<EstadoReserva>("estado"),
                MontoTotal        = reader.Numero("monto_total"),
                NombreContacto    = reader.Texto("nombre_contacto"),
                TelefonoContacto  = reader.Texto("telefono_contacto"),
                Notas             = reader.TextoONull("notas"),
                TituloCancelacion = reader.TextoONull("titulo_cancelacion"),
                MotivoCancelacion = reader.TextoONull("motivo_cancelacion"),
                CreatedAt         = reader.Momento("created_at"),
                UpdatedAt         = reader.Momento("updated_at"),
                CanceladaAt       = reader.MomentoONull("cancelada_at"),
            });
        }

        return reservas;
    }

    private static Mensaje MapearMensaje(NpgsqlDataReader r) => new()
    {
        Id        = r.Id("id"),
        ReservaId = r.Id("reserva_id"),
        AutorId   = r.Id("autor_id"),
        Cuerpo    = r.Texto("cuerpo"),
        CreatedAt = r.Momento("created_at"),
    };
}
