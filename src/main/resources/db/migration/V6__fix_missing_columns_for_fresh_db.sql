-- =============================================================================
-- Migración V6: Alinear columnas de entidades JPA en bases de datos nuevas
-- (clientes.fecha_registro y cuentas.fecha_creacion)
-- =============================================================================

ALTER TABLE clientes ADD COLUMN IF NOT EXISTS fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE clientes ALTER COLUMN ocupacion TYPE VARCHAR(100);
ALTER TABLE domicilios ALTER COLUMN estado TYPE VARCHAR(100);
