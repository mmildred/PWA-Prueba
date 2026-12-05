-- =============================================================================
-- Migración V5: Campos de validación estricta, límites de operación y seguridad
-- =============================================================================

ALTER TABLE clientes ALTER COLUMN nombre TYPE VARCHAR(62);
ALTER TABLE clientes ALTER COLUMN segundo_nombre TYPE VARCHAR(62);
ALTER TABLE clientes ALTER COLUMN apellido_paterno TYPE VARCHAR(62);
ALTER TABLE clientes ALTER COLUMN apellido_materno TYPE VARCHAR(62);
ALTER TABLE clientes ALTER COLUMN apellido_materno DROP NOT NULL;

ALTER TABLE clientes ADD COLUMN IF NOT EXISTS entidad_nacimiento VARCHAR(5);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS monto_operacion_max NUMERIC(15, 2) DEFAULT 50000.00;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS intentos_fallidos INTEGER NOT NULL DEFAULT 0;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cuenta_bloqueada BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE domicilios ADD COLUMN IF NOT EXISTS clave_entidad VARCHAR(2);

CREATE INDEX IF NOT EXISTS idx_clientes_telefono_movil ON clientes(telefono_movil);
