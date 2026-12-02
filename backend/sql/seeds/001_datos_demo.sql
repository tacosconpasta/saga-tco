-- Datos de demostración: 3 comunidades, 10 usuarios, 5 afiliaciones, 14 actividades,
-- 5 paquetes y 2 reservas con su pago.
--
-- Lo aplica el Migrador al arrancar la API, solo si DATOS_DEMO vale true y la tabla
-- usuarios está vacía. No borra nada: sobre una base con datos no se ejecuta.
--
-- Todas las cuentas usan la contraseña demo1234.

-- Identificador estable a partir de un alias legible. Las filas se referencian entre
-- sí por alias ('u-admin', 'c-embera') y cada instalación obtiene los mismos uuid.
CREATE FUNCTION pg_temp.sid(alias text) RETURNS uuid
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT md5('saga-demo:' || alias)::uuid $$;

-- Fecha de referencia de los datos: 30 de noviembre de 2026, 10:00 en Panamá. Las
-- fechas de creación y las fechas de los paquetes se calculan a partir de ella.
CREATE FUNCTION pg_temp.ref() RETURNS timestamptz
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT TIMESTAMPTZ '2026-11-30 10:00:00-05' $$;

-- Momento situado N días antes de la referencia.
CREATE FUNCTION pg_temp.hace(dias integer) RETURNS timestamptz
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT pg_temp.ref() - make_interval(days => dias) $$;

-- Día situado N días después de la referencia.
CREATE FUNCTION pg_temp.dia(desplazamiento integer) RETURNS date
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT DATE '2026-11-30' + desplazamiento $$;


INSERT INTO usuarios
    (id, email, password_hash, rol, nombre, intereses, region_favorita,
     nombre_emprendimiento, descripcion_emprendimiento, created_at, updated_at)
SELECT pg_temp.sid(u.alias), u.email, crypt('demo1234', gen_salt('bf', 10)), u.rol, u.nombre,
       u.intereses, u.region_favorita, u.emprendimiento, u.descripcion,
       pg_temp.hace(u.dias), pg_temp.hace(u.dias)
FROM (VALUES
    ('u-admin',  'admin@saga.com',       'admin',     'Eduardo Membora',      '{}'::text[], NULL, NULL, NULL, 60),
    ('u-admin2', 'admin.guna@saga.com',  'admin',     'Iguaibilikinya Pérez', '{}'::text[], NULL, NULL, NULL, 58),
    ('u-admin3', 'admin.ngabe@saga.com', 'admin',     'Nidia Jiménez',        '{}'::text[], NULL, NULL, NULL, 55),
    ('u-prov',   'proveedor@saga.com',   'proveedor', 'Lucía Cunampia',       '{}'::text[], NULL,
        'Tejidos de Drua', 'Cestería tradicional en chunga y wérregue, tinturada con tintes naturales.', 40),
    ('u-prov2',  'mateo@saga.com',       'proveedor', 'Mateo Opua',           '{}'::text[], NULL,
        'Río Vivo Expediciones', 'Recorridos en cayuco y senderos de selva guiados.', 38),
    ('u-prov3',  'sofia@saga.com',       'proveedor', 'Sofía Tigre',          '{}'::text[], NULL,
        'Cocina de Fogón', 'Gastronomía emberá: patacón, sábalo ahumado y chicha.', 35),
    ('u-prov4',  'kantule@saga.com',     'proveedor', 'Olonibiginya Kantule', '{}'::text[], NULL,
        'Molas de Cartí', 'Molas cosidas a mano con técnica de aplicación inversa.', 33),
    ('u-prov5',  'bbuilgwa@saga.com',    'proveedor', 'Demetrio Bukota',      '{}'::text[], NULL,
        'Chácaras Ngäbe', 'Bolsos de fibra de pita y talleres de tejido.', 30),
    ('u-tur',    'turista@saga.com',     'turista',   'Camila Restrepo',      '{artesania,naturaleza}'::text[], 'Darién', NULL, NULL, 20),
    ('u-tur2',   'james@saga.com',       'turista',   'James Walker',         '{aventura,ceremonia}'::text[],   NULL,     NULL, NULL, 15)
) AS u (alias, email, rol, nombre, intereses, region_favorita, emprendimiento, descripcion, dias);


INSERT INTO comunidades
    (id, admin_id, nombre, region, descripcion, foto, idioma, cupo_maximo,
     politica_pago, porcentaje_abono, politica_cancelacion, created_at, updated_at)
SELECT pg_temp.sid(c.alias), pg_temp.sid(c.admin), c.nombre, c.region, c.descripcion, c.foto, c.idioma,
       c.cupo_maximo, c.politica_pago, c.porcentaje_abono, c.politica_cancelacion,
       pg_temp.hace(c.dias), pg_temp.hace(c.dias)
FROM (VALUES
    ('c-embera', 'u-admin', 'Emberá Drua', 'Darién',
        'Comunidad emberá a orillas del río Chagres. Vida en cayuco, cestería de chunga y danzas ancestrales rodeadas de selva tropical.',
        '🌺', 'Emberá', 12, 'anticipado', 40,
        'Reembolso del 100% del abono si se cancela con más de 7 días de anticipación.', 60),
    ('c-guna', 'u-admin2', 'Cartí Sugdup', 'Guna Yala',
        'Isla guna en el archipiélago de San Blas. Molas de colores, cabañas sobre el mar turquesa y navegación entre cayos.',
        '🐚', 'Dulegaya', 16, 'anticipado', 50,
        'Reembolso del 70% del abono hasta 5 días antes de la fecha reservada.', 58),
    ('c-ngabe', 'u-admin3', 'Soloy', 'Ngäbe-Buglé',
        'Poblado ngäbe en las montañas de Chiriquí. Cascadas, balsería, cacao orgánico y tejido de chácaras de pita.',
        '⛰️', 'Ngäbere', 10, 'completo', 100,
        'Reembolso del 100% hasta 10 días antes; 50% entre 10 y 3 días.', 55)
) AS c (alias, admin, nombre, region, descripcion, foto, idioma, cupo_maximo,
        politica_pago, porcentaje_abono, politica_cancelacion, dias);


INSERT INTO afiliaciones (id, proveedor_id, comunidad_id, estado, mensaje, solicitada_at, resuelta_at)
SELECT pg_temp.sid(a.alias), pg_temp.sid(a.proveedor), pg_temp.sid(a.comunidad), a.estado, a.mensaje,
       pg_temp.hace(a.dias_solicitud),
       CASE WHEN a.dias_resolucion IS NULL THEN NULL ELSE pg_temp.hace(a.dias_resolucion) END
FROM (VALUES
    ('m-prov-embera',  'u-prov',  'c-embera', 'aprobada',  NULL, 40, 39),
    ('m-prov2-embera', 'u-prov2', 'c-embera', 'aprobada',  NULL, 38, 37),
    ('m-prov3-embera', 'u-prov3', 'c-embera', 'pendiente',
        'Quiero ofrecer experiencias gastronómicas para los visitantes.', 2, NULL),
    ('m-prov4-guna',   'u-prov4', 'c-guna',   'aprobada',  NULL, 33, 32),
    ('m-prov5-ngabe',  'u-prov5', 'c-ngabe',  'aprobada',  NULL, 30, 29)
) AS a (alias, proveedor, comunidad, estado, mensaje, dias_solicitud, dias_resolucion);


INSERT INTO actividades
    (id, proveedor_id, comunidad_id, titulo, descripcion, duracion, precio,
     categoria, capacidad, estado, created_at, updated_at)
SELECT pg_temp.sid(a.alias), pg_temp.sid(a.proveedor), pg_temp.sid(a.comunidad), a.titulo, a.descripcion,
       a.duracion, a.precio, a.categoria, a.capacidad, a.estado,
       pg_temp.hace(a.dias), pg_temp.hace(a.dias)
FROM (VALUES
    ('a-cesteria', 'u-prov', 'c-embera', 'Taller de cestería en chunga',
        'Aprende a tejer una canasta con fibra de chunga junto a maestras tejedoras, usando tintes naturales de jagua y achiote.',
        '3 horas', 35, 'artesania', 8, 'aprobada', 36),
    ('a-jagua', 'u-prov', 'c-embera', 'Pintura corporal de jagua',
        'Diseños tradicionales kipará con tinte de jagua aplicados a mano. Una experiencia de identidad y arte efímero.',
        '1 hora', 18, 'ceremonia', 10, 'aprobada', 34),
    ('a-cayuco', 'u-prov2', 'c-embera', 'Travesía en cayuco por el Chagres',
        'Navegación en piragua de madera por el río Chagres hasta una cascada escondida en la selva.',
        'Medio día', 45, 'aventura', 6, 'aprobada', 33),
    ('a-sendero', 'u-prov2', 'c-embera', 'Sendero de plantas medicinales',
        'Caminata guiada por el botánico de la comunidad para conocer plantas curativas y su uso ancestral.',
        '2 horas', 25, 'naturaleza', 12, 'aprobada', 31),
    ('a-danza', 'u-prov2', 'c-embera', 'Danza y música tradicional',
        'Presentación de danzas emberá con flautas y tambores, con invitación a participar.',
        '1.5 horas', 20, 'ceremonia', 20, 'aprobada', 30),
    ('a-fogon', 'u-prov', 'c-embera', 'Almuerzo de fogón emberá',
        'Sábalo fresco envuelto en hoja de bijao, patacones y chicha de maíz, cocinado a fuego de leña.',
        '2 horas', 22, 'gastronomia', 16, 'esperando_aprobacion', 1),
    ('a-mola', 'u-prov4', 'c-guna', 'Taller de mola: aplicación inversa',
        'Cose tu propia mola con la técnica de capas y aplicación inversa que distingue al arte guna.',
        '3 horas', 40, 'artesania', 8, 'aprobada', 28),
    ('a-cayos', 'u-prov4', 'c-guna', 'Navegación entre cayos de San Blas',
        'Recorrido en lancha por cayos de arena blanca, piscinas naturales y snorkel sobre arrecife.',
        'Día completo', 60, 'aventura', 12, 'aprobada', 26),
    ('a-pescado', 'u-prov4', 'c-guna', 'Pesca artesanal y almuerzo isleño',
        'Sal a pescar con redes tradicionales y cocina tu captura con coco rallado al estilo guna.',
        'Medio día', 38, 'gastronomia', 8, 'aprobada', 24),
    ('a-cabana', 'u-prov4', 'c-guna', 'Noche en cabaña sobre el mar',
        'Hospedaje en cabaña de caña sobre pilotes, con cena, fogata y relatos de la cosmovisión guna.',
        'Pernocta', 55, 'naturaleza', 10, 'aprobada', 22),
    ('a-chacara', 'u-prov5', 'c-ngabe', 'Tejido de chácara de pita',
        'Extrae la fibra de la pita y aprende los nudos del bolso tradicional ngäbe con tintes vegetales.',
        '4 horas', 30, 'artesania', 6, 'aprobada', 20),
    ('a-cascada', 'u-prov5', 'c-ngabe', 'Cascadas de Soloy',
        'Caminata a tres cascadas escalonadas con baño en pozas de agua cristalina de montaña.',
        'Medio día', 28, 'naturaleza', 14, 'aprobada', 18),
    ('a-cacao', 'u-prov5', 'c-ngabe', 'Ruta del cacao orgánico',
        'De la mazorca a la taza: cosecha, fermentación y molienda para preparar chocolate caliente ngäbe.',
        '3 horas', 26, 'gastronomia', 12, 'aprobada', 16),
    ('a-balseria', 'u-prov5', 'c-ngabe', 'Demostración de balsería',
        'Conoce la balsería, el juego ritual ngäbe, con narración de su significado y simbolismo.',
        '2 horas', 22, 'ceremonia', 20, 'esperando_aprobacion', 1)
) AS a (alias, proveedor, comunidad, titulo, descripcion, duracion, precio, categoria, capacidad, estado, dias);


INSERT INTO paquetes (id, comunidad_id, titulo, descripcion, precio, cupo, created_at, updated_at)
SELECT pg_temp.sid(p.alias), pg_temp.sid(p.comunidad), p.titulo, p.descripcion, p.precio, p.cupo,
       pg_temp.hace(p.dias), pg_temp.hace(p.dias)
FROM (VALUES
    ('p-embera-full', 'c-embera', 'Inmersión Emberá Drua · 1 día',
        'Un día completo en Emberá Drua: travesía en cayuco, cestería, danza y almuerzo de fogón a orillas del Chagres.',
        95, 10, 28),
    ('p-embera-arte', 'c-embera', 'Arte y cuerpo Emberá',
        'Tarde dedicada al arte: pintura de jagua, cestería de chunga y sendero de plantas medicinales.',
        70, 8, 25),
    ('p-guna-islas', 'c-guna', 'San Blas Esencial · 2 días',
        'Dos días entre los cayos: navegación, mola, pesca artesanal y pernocta en cabaña sobre el mar.',
        180, 12, 21),
    ('p-guna-dia', 'c-guna', 'Cayos de San Blas en un día',
        'Escapada de un día: navegación entre cayos y almuerzo isleño con pesca artesanal.',
        90, 12, 19),
    ('p-ngabe-montana', 'c-ngabe', 'Montaña Ngäbe · Cacao y Cascadas',
        'Aventura de montaña en Soloy: cascadas, ruta del cacao orgánico y tejido de chácara de pita.',
        78, 10, 15)
) AS p (alias, comunidad, titulo, descripcion, precio, cupo, dias);


INSERT INTO paquetes_actividades (paquete_id, actividad_id, orden)
SELECT pg_temp.sid(p.paquete), pg_temp.sid(a.actividad), a.orden::integer
FROM (VALUES
    ('p-embera-full',   ARRAY['a-cayuco', 'a-cesteria', 'a-danza']),
    ('p-embera-arte',   ARRAY['a-jagua', 'a-cesteria', 'a-sendero']),
    ('p-guna-islas',    ARRAY['a-cayos', 'a-mola', 'a-pescado', 'a-cabana']),
    ('p-guna-dia',      ARRAY['a-cayos', 'a-pescado']),
    ('p-ngabe-montana', ARRAY['a-cascada', 'a-cacao', 'a-chacara'])
) AS p (paquete, actividades)
CROSS JOIN LATERAL unnest(p.actividades) WITH ORDINALITY AS a (actividad, orden);


INSERT INTO paquetes_fechas (paquete_id, fecha)
SELECT pg_temp.sid(p.paquete), pg_temp.dia(d.desplazamiento)
FROM (VALUES
    ('p-embera-full',   ARRAY[7, 14, 21, 30]),
    ('p-embera-arte',   ARRAY[10, 17, 24]),
    ('p-guna-islas',    ARRAY[9, 16, 23, 35]),
    ('p-guna-dia',      ARRAY[8, 15, 22]),
    ('p-ngabe-montana', ARRAY[12, 19, 26])
) AS p (paquete, desplazamientos)
CROSS JOIN LATERAL unnest(p.desplazamientos) AS d (desplazamiento);


INSERT INTO reservas
    (id, turista_id, paquete_id, comunidad_id, fecha, personas, estado, monto_total,
     nombre_contacto, telefono_contacto, notas, created_at, updated_at)
SELECT pg_temp.sid(r.alias), pg_temp.sid(r.turista), pg_temp.sid(r.paquete), pg_temp.sid(r.comunidad),
       pg_temp.dia(r.desplazamiento), r.personas, 'confirmada', r.monto_total,
       r.nombre_contacto, r.telefono_contacto, r.notas, pg_temp.hace(r.dias), pg_temp.hace(r.dias)
FROM (VALUES
    ('r-1', 'u-tur',  'p-embera-full', 'c-embera', 7, 2, 190, 'Camila Restrepo', '+507 6123 4567',
        'Una persona es vegetariana.', 5),
    ('r-2', 'u-tur2', 'p-guna-islas',  'c-guna',   9, 3, 540, 'James Walker',    '+1 305 555 0199',
        NULL, 3)
) AS r (alias, turista, paquete, comunidad, desplazamiento, personas, monto_total,
        nombre_contacto, telefono_contacto, notas, dias);


-- Abonos anticipados: 40 % de 190 y 50 % de 540, según la política de cada comunidad.
-- La referencia de la transacción sale del alias, como los demás identificadores.
INSERT INTO pagos
    (id, reserva_id, monto, metodo, estado, tipo, created_at,
     transaccion_id, codigo_autorizacion, marca_tarjeta, ultimos_4)
SELECT pg_temp.sid(p.alias), pg_temp.sid(p.reserva), p.monto, 'Tarjeta •••• ' || p.ultimos_4,
       'completado', 'anticipado', pg_temp.hace(p.dias),
       'txn_' || replace(pg_temp.sid(p.alias)::text, '-', ''), p.autorizacion, p.marca, p.ultimos_4
FROM (VALUES
    ('pay-1', 'r-1', 76,  'visa', '4242', '418305', 5),
    ('pay-2', 'r-2', 270, 'visa', '1881', '902761', 3)
) AS p (alias, reserva, monto, marca, ultimos_4, autorizacion, dias);
