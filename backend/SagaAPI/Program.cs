using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Npgsql;
using SagaAPI.Libraries.Autenticacion;
using SagaAPI.Libraries.BasesDeDatos;
using SagaAPI.Libraries.Pagos;

namespace SagaAPI
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            #region Configuration

            // Load environment variables
            builder.Configuration.AddEnvironmentVariables();

            // Configure logging to write to stdout.
            builder.Logging.ClearProviders();
            builder.Logging.AddConsole();

            //Cargar Servicio de SwaggerUI y configurarlo, si el ambiente es de Desarrollo
            if (builder.Environment.IsDevelopment())
            {
                builder.Services.AddEndpointsApiExplorer();
                builder.Services.AddSwaggerGen(options =>
                {
                    options.SwaggerDoc("v1", new OpenApiInfo
                    {
                        Title = "SAGA TCO API",
                        Version = "v1"
                    });

                    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                    {
                        Name = "Authorization",
                        In = ParameterLocation.Header,
                        Type = SecuritySchemeType.Http,
                        Scheme = "bearer",
                        BearerFormat = "JWT",
                    });

                    options.AddSecurityRequirement((document) => new OpenApiSecurityRequirement()
                    {
                        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
                    });
                });
            }

            #endregion

            #region Services

                #region General Services (Controllers, Health Checks)

                    // Register controllers for REST endpoints.
                    //
                    // Los enums viajan como texto en minúsculas con guion bajo
                    // ('esperando_aprobacion', 'anticipado'), igual que los valores
                    // guardados en la base. Sin el conversor saldrían como números, y
                    // Swagger no podría declarar la lista de valores.
                    builder.Services.AddControllers().AddJsonOptions(options =>
                        options.JsonSerializerOptions.Converters.Add(
                            new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower)));

                    // Un error no previsto responde 500 con un ProblemDetails, sin
                    // detalles internos, y queda en el log.
                    builder.Services.AddProblemDetails();

                    // Register health checks.
                    builder.Services.AddHealthChecks();

                    // HSTS a un año. El valor por defecto de ASP.NET son 30 días, que
                    // para un encabezado cuyo propósito es sobrevivir entre visitas es
                    // poco. Sin includeSubDomains ni preload: los dos son difíciles de
                    // revertir.
                    builder.Services.AddHsts(options => options.MaxAge = TimeSpan.FromDays(365));

                #endregion


                #region Database Services

                    // Un solo pool de conexiones para toda la aplicación. Cada clase de
                    // acceso a datos lo recibe por su constructor.
                    var cadenaConexion = builder.Configuration["DATABASE_URL"]
                        ?? throw new InvalidOperationException("DATABASE_URL no está configurado.");

                    builder.Services.AddSingleton(NpgsqlDataSource.Create(cadenaConexion));

                    // Pasarela de pagos simulada, con el reloj del sistema para decidir
                    // si una tarjeta está vencida.
                    builder.Services.AddSingleton(TimeProvider.System);
                    builder.Services.AddSingleton<PasarelaSimulada>();

                    builder.Services.AddSingleton<Migrador>();
                    builder.Services.AddSingleton<BaseDatosAuth>();
                    builder.Services.AddSingleton<BaseDatosComunidades>();
                    builder.Services.AddSingleton<BaseDatosCatalogo>();
                    builder.Services.AddSingleton<BaseDatosReservas>();
                    builder.Services.AddSingleton<BaseDatosNotificaciones>();

                #endregion


                #region Authentication Service

                    // La autenticación es propia: la API emite sus JWT y los valida con
                    // la misma clave simétrica (JWT_SECRET). No interviene ningún
                    // proveedor de identidad externo.
                    var emisorTokens = new EmisorTokens(builder.Configuration, builder.Environment);
                    builder.Services.AddSingleton(emisorTokens);

                    //Añadir verificación de JWTs
                    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                        .AddJwtBearer(options =>
                        {
                            options.TokenValidationParameters = new TokenValidationParameters
                            {
                                ValidateIssuer = true,
                                ValidIssuer = EmisorTokens.Emisor,
                                ValidateAudience = true,
                                ValidAudience = EmisorTokens.Audiencia,
                                ValidateLifetime = true,
                                ValidateIssuerSigningKey = true,
                                IssuerSigningKey = emisorTokens.Clave,
                                ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                                ClockSkew = TimeSpan.FromMinutes(1),
                            };

                            if (builder.Environment.IsDevelopment())
                            {
                                options.IncludeErrorDetails = true;
                            }
                        });

                #endregion


                #region Authorization Service

                builder.Services.AddAuthorization();

                #endregion


            #endregion



            #region Build Configuration

            //App building
            var app = builder.Build();

            // Esquema y datos de demostración antes de atender peticiones. Si la base
            // no responde o una migración falla, la API no arranca.
            await app.Services.GetRequiredService<Migrador>().AplicarAsync();

            app.UseExceptionHandler();

            //Enable OpenAPI only in development.
            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            // TLS lo termina el proxy de nginx, así que el esquema real solo llega en
            // X-Forwarded-Proto. Sin declarar cuáles cabeceras leer, UseForwardedHeaders
            // se llama con ForwardedHeaders.None y no hace nada: Request.IsHttps queda en
            // false detrás del proxy y HSTS nunca se emite.
            //
            // KnownIPNetworks y KnownProxies se vacían porque el proxy tiene una IP
            // dinámica dentro de la red de compose y por defecto solo se confía en
            // loopback. Es seguro únicamente porque en producción el puerto 8080 NO se
            // publica en el host (compose.prod.yaml usa expose, no ports): si se
            // publicara, cualquiera podría mandar X-Forwarded-Proto: https a mano y
            // mentir sobre el esquema.
            var opcionesProxy = new ForwardedHeadersOptions
            {
                ForwardedHeaders = ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedFor,
            };
            opcionesProxy.KnownIPNetworks.Clear();
            opcionesProxy.KnownProxies.Clear();
            app.UseForwardedHeaders(opcionesProxy);

            // HSTS solo fuera de Development. En desarrollo el puerto 80 del proxy
            // atiende en claro, y el encabezado dejaría el navegador clavado en HTTPS
            // contra localhost durante un año.
            //
            // No se usa UseHttpsRedirection: el 301 lo hace nginx en el borde, que es donde
            // vive el TLS. Duplicarlo aquí agrega el riesgo de un bucle de redirecciones si
            // las cabeceras de proxy dejan de ser confiables, y no cubre nada que
            // nginx no cubra ya.
            if (!app.Environment.IsDevelopment())
            {
                app.UseHsts();
            }

            // Authentication must run before authorization.
            app.UseAuthentication();
            app.UseAuthorization();

            // Map controller routes.
            app.MapControllers();

            // Health check endpoint.
            // Used by orchestration platforms to determine container health.
            app.MapHealthChecks("/health");

            #endregion

            await app.RunAsync();
        }
    }
}
