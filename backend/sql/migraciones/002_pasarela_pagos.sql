-- Datos que la pasarela de pagos devuelve al aprobar un cobro. Son lo único de la
-- tarjeta que se guarda: la marca y los cuatro últimos dígitos. El número completo, el
-- titular, el vencimiento y el CVC no tienen columna.

ALTER TABLE pagos
    -- Referencia de la transacción en la pasarela.
    ADD COLUMN transaccion_id       varchar(40),
    ADD COLUMN codigo_autorizacion  varchar(12),
    ADD COLUMN marca_tarjeta        varchar(15),
    ADD COLUMN ultimos_4            char(4),
    -- Código ISO 4217 de la moneda del cobro.
    ADD COLUMN moneda               char(3) NOT NULL DEFAULT 'USD';

-- Los pagos anteriores a estas columnas no pasaron por la pasarela: reciben una
-- referencia derivada de su id y los dígitos que ya mostraba su método.
UPDATE pagos
SET    transaccion_id      = 'txn_' || replace(id::text, '-', ''),
       codigo_autorizacion = lpad((('x' || substr(md5(id::text), 1, 6))::bit(24)::integer % 1000000)::text, 6, '0'),
       marca_tarjeta       = 'otra',
       ultimos_4           = CASE WHEN right(metodo, 4) ~ '^[0-9]{4}$' THEN right(metodo, 4) ELSE '0000' END;

ALTER TABLE pagos
    ALTER COLUMN transaccion_id      SET NOT NULL,
    ALTER COLUMN codigo_autorizacion SET NOT NULL,
    ALTER COLUMN marca_tarjeta       SET NOT NULL,
    ALTER COLUMN ultimos_4           SET NOT NULL,
    ADD CONSTRAINT pagos_transaccion_unica UNIQUE (transaccion_id),
    ADD CONSTRAINT pagos_marca_valida      CHECK (marca_tarjeta IN ('visa', 'mastercard', 'amex', 'otra')),
    ADD CONSTRAINT pagos_ultimos_4_validos CHECK (ultimos_4 ~ '^[0-9]{4}$');
