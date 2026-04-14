-- =========================================================
-- SQL Script para crear usuarios en la base de datos
-- ERP Vallegrande - Authentication System
-- =========================================================

-- Crear usuario admin
INSERT INTO Usuario (nombre, username, rol, contrasenaHash, isActive)
VALUES ('Admin', 'admin', 'admin', '$2b$10$I5d0ggAbCS4oEEGw64IyFuxsVB/Kdom182tlBBZrG7NKxvMXZNRwi', true);

-- Crear usuario empleado de prueba 1
INSERT INTO Usuario (nombre, username, rol, contrasenaHash, isActive)
VALUES ('Juan Pérez', 'juan', 'employee', '$2b$10$I5d0ggAbCS4oEEGw64IyFuxsVB/Kdom182tlBBZrG7NKxvMXZNRwi', true);

-- Crear usuario empleado de prueba 2
INSERT INTO Usuario (nombre, username, rol, contrasenaHash, isActive)
VALUES ('María García', 'maria', 'employee', '$2b$10$I5d0ggAbCS4oEEGw64IyFuxsVB/Kdom182tlBBZrG7NKxvMXZNRwi', true);

-- =========================================================
-- CREDENCIALES DE PRUEBA:
-- =========================================================
-- Admin:
--   Username: admin
--   Password: admin123
--
-- Empleado 1:
--   Username: juan
--   Password: admin123
--
-- Empleado 2:
--   Username: maria
--   Password: admin123
-- =========================================================

-- Ver los usuarios creados
SELECT idUsuario, nombre, username, rol, isActive FROM Usuario;
