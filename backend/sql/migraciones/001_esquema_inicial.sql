-- Esquema inicial de SAGA TCO.
--
-- Los valores de los CHECK son los mismos nombres que serializa la API para sus
-- enums (minúsculas con guion bajo), de modo que lo que viaja por JSON es lo que
-- queda guardado.

-- crypt() y gen_salt() para las contraseñas, gen_random_uuid() para las claves.
CREATE EXTENSION IF NOT EXISTS pgcrypto;


CREATE TABLE IF NOT EXISTS usuarios (
    id                          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Siempre en minúsculas: la API lo normaliza antes de escribir y de comparar.
    email                       varchar(254) NOT NULL UNIQUE,
    -- bcrypt generado por pgcrypto. Nunca sale de la base.
    password_hash               text         NOT NULL,
    rol                         varchar(15)  NOT NULL CHECK (rol IN ('turista', 'proveedor', 'admin')),
    nombre                      varchar(80)  NOT NULL,
    -- Solo turistas.
    intereses                   text[]       NOT NULL DEFAULT '{}',
    region_favorita             varchar(60),
    -- Solo proveedores.
    nombre_emprendimiento       varchar(80),
    descripcion_emprendimiento  text,
    activo                      boolean      NOT NULL DEFAULT true,
    created_at                  timestamptz  NOT NULL DEFAULT now(),
    updated_at                  timestamptz  NOT NULL DEFAULT now(),
    ultimo_login                timestamptz
);


CREATE TABLE IF NOT EXISTS comunidades (
    id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id              uuid          NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
    nombre                varchar(80)   NOT NULL,
    region                varchar(60)   NOT NULL,
    descripcion           text          NOT NULL DEFAULT '',
    -- Emoji representativo o URL de una imagen.
    foto                  text          NOT NULL DEFAULT '',
    idioma                varchar(60)   NOT NULL DEFAULT '',
    -- Tope de cupo que puede tener un paquete de la comunidad.
    cupo_maximo           integer       NOT NULL CHECK (cupo_maximo > 0),
    politica_pago         varchar(15)   NOT NULL CHECK (politica_pago IN ('completo', 'anticipado')),
    -- Porcentaje del abono cuando politica_pago = 'anticipado'.
    porcentaje_abono      integer       NOT NULL CHECK (porcentaje_abono BETWEEN 1 AND 100),
    politica_cancelacion  text          NOT NULL DEFAULT '',
    created_at            timestamptz   NOT NULL DEFAULT now(),
    updated_at            timestamptz   NOT NULL DEFAULT now()
);

-- Un administrador gestiona una sola comunidad. La API depende de este índice para
-- responder 409 cuando dos altas simultáneas del mismo administrador se cruzan.
CREATE UNIQUE INDEX IF NOT EXISTS comunidades_admin_unico ON comunidades (admin_id);


CREATE TABLE IF NOT EXISTS afiliaciones (
    id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    proveedor_id   uuid         NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    comunidad_id   uuid         NOT NULL REFERENCES comunidades (id) ON DELETE CASCADE,
    estado         varchar(15)  NOT NULL DEFAULT 'pendiente'
                                CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    mensaje        text,
    solicitada_at  timestamptz  NOT NULL DEFAULT now(),
    resuelta_at    timestamptz
);

-- Un proveedor tiene a lo sumo una afiliación viva (pendiente o aprobada). Las
-- rechazadas quedan como historial y no bloquean una solicitud posterior.
CREATE UNIQUE INDEX IF NOT EXISTS afiliaciones_viva_unica
    ON afiliaciones (proveedor_id) WHERE estado <> 'rechazada';

CREATE INDEX IF NOT EXISTS afiliaciones_comunidad ON afiliaciones (comunidad_id);


CREATE TABLE IF NOT EXISTS actividades (
    id             uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    proveedor_id   uuid           NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
    comunidad_id   uuid           NOT NULL REFERENCES comunidades (id) ON DELETE CASCADE,
    titulo         varchar(120)   NOT NULL,
    descripcion    text           NOT NULL,
    -- Texto libre: "3 horas", "Medio día", "Pernocta".
    duracion       varchar(40)    NOT NULL DEFAULT '',
    precio         numeric(10,2)  NOT NULL CHECK (precio > 0),
    fotos          text[]         NOT NULL DEFAULT '{}',
    categoria      varchar(15)    NOT NULL
                                  CHECK (categoria IN ('artesania', 'gastronomia', 'naturaleza', 'ceremonia', 'aventura')),
    capacidad      integer        NOT NULL CHECK (capacidad > 0),
    estado         varchar(25)    NOT NULL DEFAULT 'esperando_aprobacion'
                                  CHECK (estado IN ('esperando_aprobacion', 'aprobada', 'rechazada')),
    nota_revision  text,
    created_at     timestamptz    NOT NULL DEFAULT now(),
    updated_at     timestamptz    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS actividades_proveedor ON actividades (proveedor_id);
CREATE INDEX IF NOT EXISTS actividades_comunidad ON actividades (comunidad_id, estado);


CREATE TABLE IF NOT EXISTS paquetes (
    id            uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    comunidad_id  uuid           NOT NULL REFERENCES comunidades (id) ON DELETE CASCADE,
    titulo        varchar(120)   NOT NULL,
    descripcion   text           NOT NULL DEFAULT '',
    -- Precio por persona.
    precio        numeric(10,2)  NOT NULL CHECK (precio > 0),
    -- Personas que caben en cada fecha.
    cupo          integer        NOT NULL CHECK (cupo > 0),
    fotos         text[]         NOT NULL DEFAULT '{}',
    -- Un paquete retirado deja de ofrecerse, pero la fila se conserva porque las
    -- reservas la referencian.
    activo        boolean        NOT NULL DEFAULT true,
    created_at    timestamptz    NOT NULL DEFAULT now(),
    updated_at    timestamptz    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS paquetes_comunidad ON paquetes (comunidad_id) WHERE activo;


CREATE TABLE IF NOT EXISTS paquetes_actividades (
    paquete_id    uuid     NOT NULL REFERENCES paquetes (id) ON DELETE CASCADE,
    actividad_id  uuid     NOT NULL REFERENCES actividades (id) ON DELETE CASCADE,
    -- Posición de la actividad dentro del paquete, tal como la ordenó el administrador.
    orden         integer  NOT NULL,
    PRIMARY KEY (paquete_id, actividad_id)
);

CREATE INDEX IF NOT EXISTS paquetes_actividades_actividad ON paquetes_actividades (actividad_id);


CREATE TABLE IF NOT EXISTS paquetes_fechas (
    paquete_id  uuid  NOT NULL REFERENCES paquetes (id) ON DELETE CASCADE,
    fecha       date  NOT NULL,
    PRIMARY KEY (paquete_id, fecha)
);


CREATE TABLE IF NOT EXISTS reservas (
    id                  uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    turista_id          uuid           NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
    paquete_id          uuid           NOT NULL REFERENCES paquetes (id) ON DELETE RESTRICT,
    comunidad_id        uuid           NOT NULL REFERENCES comunidades (id) ON DELETE RESTRICT,
    fecha               date           NOT NULL,
    personas            integer        NOT NULL CHECK (personas > 0),
    estado              varchar(15)    NOT NULL DEFAULT 'confirmada'
                                       CHECK (estado IN ('confirmada', 'cancelada', 'completada')),
    -- Precio del paquete por personas al momento de reservar. No se recalcula si el
    -- paquete cambia de precio.
    monto_total         numeric(10,2)  NOT NULL CHECK (monto_total >= 0),
    nombre_contacto     varchar(80)    NOT NULL,
    telefono_contacto   varchar(30)    NOT NULL,
    notas               text,
    titulo_cancelacion  varchar(120),
    motivo_cancelacion  text,
    created_at          timestamptz    NOT NULL DEFAULT now(),
    updated_at          timestamptz    NOT NULL DEFAULT now(),
    cancelada_at        timestamptz,

    -- Una cancelación siempre dice por qué.
    CONSTRAINT reservas_cancelacion_con_motivo CHECK (
        estado <> 'cancelada'
        OR (titulo_cancelacion IS NOT NULL AND motivo_cancelacion IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS reservas_turista   ON reservas (turista_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reservas_comunidad ON reservas (comunidad_id, created_at DESC);
-- El cupo ocupado de una fecha es la suma de las reservas confirmadas.
CREATE INDEX IF NOT EXISTS reservas_cupo      ON reservas (paquete_id, fecha) WHERE estado = 'confirmada';


CREATE TABLE IF NOT EXISTS pagos (
    id          uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Una reserva tiene un único pago.
    reserva_id  uuid           NOT NULL UNIQUE REFERENCES reservas (id) ON DELETE CASCADE,
    monto       numeric(10,2)  NOT NULL CHECK (monto >= 0),
    -- Descripción del medio simulado: "Tarjeta •••• 4242".
    metodo      varchar(40)    NOT NULL,
    estado      varchar(15)    NOT NULL CHECK (estado IN ('procesando', 'completado', 'reembolsado')),
    tipo        varchar(15)    NOT NULL CHECK (tipo IN ('completo', 'anticipado')),
    created_at  timestamptz    NOT NULL DEFAULT now()
);


CREATE TABLE IF NOT EXISTS reembolsos (
    id          uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    pago_id     uuid           NOT NULL UNIQUE REFERENCES pagos (id) ON DELETE CASCADE,
    reserva_id  uuid           NOT NULL REFERENCES reservas (id) ON DELETE CASCADE,
    monto       numeric(10,2)  NOT NULL CHECK (monto >= 0),
    estado      varchar(15)    NOT NULL DEFAULT 'emitido' CHECK (estado IN ('emitido')),
    motivo      text           NOT NULL,
    created_at  timestamptz    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reembolsos_reserva ON reembolsos (reserva_id);


CREATE TABLE IF NOT EXISTS mensajes (
    id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    reserva_id  uuid         NOT NULL REFERENCES reservas (id) ON DELETE CASCADE,
    autor_id    uuid         NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
    cuerpo      text         NOT NULL,
    created_at  timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mensajes_reserva ON mensajes (reserva_id, created_at);


CREATE TABLE IF NOT EXISTS notificaciones (
    id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id  uuid          NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    tipo        varchar(25)   NOT NULL
                              CHECK (tipo IN ('afiliacion_nueva', 'afiliacion_resuelta', 'actividad_nueva',
                                              'actividad_resuelta', 'reserva_confirmada', 'reserva_cancelada',
                                              'mensaje_nuevo')),
    titulo      varchar(160)  NOT NULL,
    cuerpo      text          NOT NULL,
    leida       boolean       NOT NULL DEFAULT false,
    -- Identificadores del objeto al que apunta la notificación, como
    -- {"reservaId": "..."}.
    datos       jsonb,
    created_at  timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notificaciones_usuario ON notificaciones (usuario_id, created_at DESC);
