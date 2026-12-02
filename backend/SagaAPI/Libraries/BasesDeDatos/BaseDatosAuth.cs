using Npgsql;

namespace SagaAPI.Libraries.BasesDeDatos;

/// <summary>
/// Operaciones de base de datos para el módulo de Auth: registro, credenciales,
/// perfil y el directorio de usuarios con los que alguien tiene relación.
///
/// Las contraseñas se guardan y se comparan con bcrypt dentro de la base (pgcrypto).
/// La columna password_hash no se lee nunca hacia la aplicación.
/// </summary>
public class BaseDatosAuth(NpgsqlDataSource pool) : BaseDatos(pool)
{
    private const string ColumnasUsuario = @"
        id, email, rol, nombre, intereses, region_favorita, nombre_emprendimiento,
        descripcion_emprendimiento, activo, created_at, updated_at, ultimo_login";

    // Factor de costo de bcrypt
    private const int CostoBcrypt = 10;


    /// <summary>
    /// Registra un usuario y, si es administrador, su comunidad, en una sola
    /// transacción: un administrador sin comunidad no llega a existir si la segunda
    /// inserción falla.
    /// </summary>
    /// <param name="request">Datos ya validados por el controlador.</param>
    /// <returns>El desenlace y, si fue exitoso, el usuario creado.</returns>
    public async Task<(ResultadoRegistro estado, Usuario? usuario)> RegistrarAsync(RegisterRequest request)
    {
        var rol = request.Rol!.Value;

        await using var conexion = await _pool.OpenConnectionAsync();
        await using var tx       = await conexion.BeginTransactionAsync();

        Usuario usuario;
        try
        {
            await using var cmd = new NpgsqlCommand($@"
                INSERT INTO usuarios
                    (email, password_hash, rol, nombre, intereses, region_favorita,
                     nombre_emprendimiento, descripcion_emprendimiento)
                VALUES
                    (@email, crypt(@password, gen_salt('bf', {CostoBcrypt})), @rol, @nombre, @intereses,
                     @region_favorita, @nombre_emprendimiento, @descripcion_emprendimiento)
                RETURNING {ColumnasUsuario}", conexion, tx);

            // Las preferencias son del turista y el emprendimiento del proveedor; lo
            // que no corresponde al rol no se guarda
            cmd.Parameters.AddWithValue("email",    NormalizarEmail(request.Email));
            cmd.Parameters.AddWithValue("password", request.Password);
            cmd.Parameters.AddWithValue("rol",      NombresEnum.ADb(rol));
            cmd.Parameters.AddWithValue("nombre",   request.Nombre.Trim());
            cmd.Parameters.AddWithValue("intereses",
                rol == Rol.Turista ? NombresDe(request.Intereses) : Array.Empty<string>());
            cmd.Parameters.AddWithValue("region_favorita",
                ONull(rol == Rol.Turista ? Limpiar(request.RegionFavorita) : null));
            cmd.Parameters.AddWithValue("nombre_emprendimiento",
                ONull(rol == Rol.Proveedor ? Limpiar(request.NombreEmprendimiento) : null));
            cmd.Parameters.AddWithValue("descripcion_emprendimiento",
                ONull(rol == Rol.Proveedor ? Limpiar(request.DescripcionEmprendimiento) : null));

            await using var reader = await cmd.ExecuteReaderAsync();
            await reader.ReadAsync();
            usuario = MapearUsuario(reader);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return (ResultadoRegistro.EmailEnUso, null);
        }

        if (rol == Rol.Admin && request.Comunidad is not null)
            await BaseDatosComunidades.InsertarComunidadAsync(conexion, tx, usuario.Id, request.Comunidad);

        await tx.CommitAsync();
        return (ResultadoRegistro.Exitoso, usuario);
    }


    /// <summary>
    /// Comprueba el correo y la contraseña y, si coinciden, anota el último login.
    /// La comparación ocurre en la base: crypt() rehace el hash con la sal guardada.
    /// </summary>
    /// <param name="email">Correo tal como lo escribió el usuario.</param>
    /// <param name="password">Contraseña en claro.</param>
    /// <returns>El usuario, o null si el correo no existe, la contraseña no coincide o la cuenta está dada de baja.</returns>
    public async Task<Usuario?> VerificarCredencialesAsync(string email, string password)
    {
        await using var cmd = _pool.CreateCommand($@"
            UPDATE usuarios
            SET    ultimo_login = now()
            WHERE  email = @email
              AND  activo
              AND  password_hash = crypt(@password, password_hash)
            RETURNING {ColumnasUsuario}");

        cmd.Parameters.AddWithValue("email",    NormalizarEmail(email));
        cmd.Parameters.AddWithValue("password", password);

        await using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapearUsuario(reader) : null;
    }


    /// <summary>Busca un usuario por su id, que es el claim "sub" del token.</summary>
    /// <param name="id">Id del usuario.</param>
    /// <returns>El usuario, o null si no existe. No filtra por activo: eso lo decide ControladorAutenticado.</returns>
    public async Task<Usuario?> ObtenerUsuarioPorIdAsync(Guid id)
    {
        await using var cmd = _pool.CreateCommand($"SELECT {ColumnasUsuario} FROM usuarios WHERE id = @id");
        cmd.Parameters.AddWithValue("id", id);

        await using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapearUsuario(reader) : null;
    }


    /// <summary>
    /// Actualiza los datos que el usuario corrige desde su perfil. De los campos
    /// opcionales solo se tocan los de su rol; los demás conservan su valor.
    /// </summary>
    /// <param name="usuario">Usuario autenticado.</param>
    /// <param name="request">Datos ya validados por el controlador.</param>
    /// <returns>El usuario con los cambios aplicados.</returns>
    public async Task<Usuario> ActualizarPerfilAsync(Usuario usuario, ActualizarPerfilRequest request)
    {
        bool esTurista   = usuario.Rol == Rol.Turista;
        bool esProveedor = usuario.Rol == Rol.Proveedor;

        await using var cmd = _pool.CreateCommand($@"
            UPDATE usuarios
            SET    nombre                     = @nombre,
                   intereses                  = @intereses,
                   region_favorita            = @region_favorita,
                   nombre_emprendimiento      = @nombre_emprendimiento,
                   descripcion_emprendimiento = @descripcion_emprendimiento,
                   updated_at                 = now()
            WHERE  id = @id
            RETURNING {ColumnasUsuario}");

        cmd.Parameters.AddWithValue("id",     usuario.Id);
        cmd.Parameters.AddWithValue("nombre", request.Nombre.Trim());
        cmd.Parameters.AddWithValue("intereses",
            esTurista ? NombresDe(request.Intereses) : NombresDe(usuario.Intereses));
        cmd.Parameters.AddWithValue("region_favorita",
            ONull(esTurista ? Limpiar(request.RegionFavorita) : usuario.RegionFavorita));
        cmd.Parameters.AddWithValue("nombre_emprendimiento",
            ONull(esProveedor ? Limpiar(request.NombreEmprendimiento) : usuario.NombreEmprendimiento));
        cmd.Parameters.AddWithValue("descripcion_emprendimiento",
            ONull(esProveedor ? Limpiar(request.DescripcionEmprendimiento) : usuario.DescripcionEmprendimiento));

        await using var reader = await cmd.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapearUsuario(reader);
    }


    /// <summary>
    /// Usuarios con los que quien pregunta tiene relación, para resolver los nombres
    /// que muestran las pantallas. No existe un listado general de usuarios.
    ///
    /// Un administrador ve a los proveedores con afiliación o actividades en su
    /// comunidad y a los turistas que reservaron en ella. Un turista ve a los
    /// administradores de las comunidades donde reservó, que son su contraparte en la
    /// mensajería. Todos se ven a sí mismos. Un proveedor no tiene más relaciones que
    /// resolver: la agenda ya trae el nombre del turista.
    /// </summary>
    /// <param name="usuario">Usuario autenticado.</param>
    /// <returns>El directorio. El correo solo va cuando quien pregunta es administrador, o en su propia entrada.</returns>
    public async Task<List<UsuarioPublicoResponse>> ObtenerDirectorioAsync(Usuario usuario)
    {
        await using var cmd = _pool.CreateCommand(@"
            SELECT u.id, u.rol, u.nombre, u.nombre_emprendimiento, u.descripcion_emprendimiento,
                   CASE WHEN @es_admin OR u.id = @yo THEN u.email END AS email
            FROM   usuarios u
            WHERE  u.id = @yo
               OR  u.id IN (SELECT a.proveedor_id
                            FROM   afiliaciones a
                            JOIN   comunidades c ON c.id = a.comunidad_id
                            WHERE  c.admin_id = @yo)
               OR  u.id IN (SELECT a.proveedor_id
                            FROM   actividades a
                            JOIN   comunidades c ON c.id = a.comunidad_id
                            WHERE  c.admin_id = @yo)
               OR  u.id IN (SELECT r.turista_id
                            FROM   reservas r
                            JOIN   comunidades c ON c.id = r.comunidad_id
                            WHERE  c.admin_id = @yo)
               OR  u.id IN (SELECT c.admin_id
                            FROM   reservas r
                            JOIN   comunidades c ON c.id = r.comunidad_id
                            WHERE  r.turista_id = @yo)
            ORDER  BY u.nombre");

        cmd.Parameters.AddWithValue("yo",       usuario.Id);
        cmd.Parameters.AddWithValue("es_admin", usuario.Rol == Rol.Admin);

        await using var reader = await cmd.ExecuteReaderAsync();
        var directorio = new List<UsuarioPublicoResponse>();

        while (await reader.ReadAsync())
        {
            directorio.Add(new UsuarioPublicoResponse
            {
                Id                        = reader.Id("id"),
                Rol                       = reader.Enum<Rol>("rol"),
                Nombre                    = reader.Texto("nombre"),
                Email                     = reader.TextoONull("email"),
                NombreEmprendimiento      = reader.TextoONull("nombre_emprendimiento"),
                DescripcionEmprendimiento = reader.TextoONull("descripcion_emprendimiento"),
            });
        }

        return directorio;
    }


    // El correo se guarda y se compara en minúsculas y sin espacios en los extremos
    private static string NormalizarEmail(string email) => email.Trim().ToLowerInvariant();

    private static string[] NombresDe(List<CategoriaActividad>? intereses) =>
        intereses is null ? [] : intereses.Distinct().Select(NombresEnum.ADb).ToArray();

    private static Usuario MapearUsuario(NpgsqlDataReader r) => new()
    {
        Id                        = r.Id("id"),
        Email                     = r.Texto("email"),
        Rol                       = r.Enum<Rol>("rol"),
        Nombre                    = r.Texto("nombre"),
        Intereses                 = [.. r.Textos("intereses").Select(NombresEnum.DeDb<CategoriaActividad>)],
        RegionFavorita            = r.TextoONull("region_favorita"),
        NombreEmprendimiento      = r.TextoONull("nombre_emprendimiento"),
        DescripcionEmprendimiento = r.TextoONull("descripcion_emprendimiento"),
        Activo                    = r.Booleano("activo"),
        CreatedAt                 = r.Momento("created_at"),
        UpdatedAt                 = r.Momento("updated_at"),
        UltimoLogin               = r.MomentoONull("ultimo_login"),
    };
}
