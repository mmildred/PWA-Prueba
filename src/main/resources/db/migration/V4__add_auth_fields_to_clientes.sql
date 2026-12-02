-- =============================================================================
-- Migración V4: Soporte de Autenticación de Usuarios para Web y Móvil
-- Agrega campos de contraseña y username para login unificado
-- =============================================================================

ALTER TABLE clientes ADD COLUMN IF NOT EXISTS password VARCHAR(100);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS username VARCHAR(50);

-- Asignar contraseña inicial 'Password123!' a los clientes existentes
UPDATE clientes 
SET password = 'Password123!' 
WHERE password IS NULL;

-- Asignar username por defecto usando correo
UPDATE clientes 
SET username = SPLIT_PART(correo_electronico, '@', 1) 
WHERE username IS NULL;

-- Hacer NOT NULL la contraseña una vez poblada
ALTER TABLE clientes ALTER COLUMN password SET NOT NULL;

-- Índices para búsqueda rápida en login
CREATE INDEX IF NOT EXISTS idx_clientes_username ON clientes(username);
