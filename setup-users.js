/**
 * Script para limpiar y crear usuarios de prueba
 * Uso: node setup-users.js
 */

const { sequelize, Usuario, Remision, DetalleRemision, Despacho } = require('./models');
const { hashPassword } = require('./utils/passwordUtils');

async function setupUsers() {
  try {
    console.log('🔄 Conectando a la base de datos...');
    await sequelize.authenticate();
    console.log('✅ Conexión exitosa\n');

    // Paso 0: Verificar y agregar columnas si no existen
    console.log('🔧 Verificando columnas en tabla Usuario...');
    try {
      await sequelize.query(`
        ALTER TABLE Usuario
        ADD COLUMN IF NOT EXISTS username VARCHAR(255) UNIQUE,
        ADD COLUMN IF NOT EXISTS isActive BOOLEAN DEFAULT true,
        MODIFY COLUMN rol ENUM('employee', 'admin') DEFAULT 'employee'
      `);
      console.log('✅ Columnas verificadas/agregadas\n');
    } catch (err) {
      // Si hay error, continuamos igual
      console.log('ℹ️  Columnas ya existen\n');
    }

    // Paso 1: Limpiar datos relacionados (por orden de dependencias)
    console.log('🗑️  Limpiando datos relacionados...');

    const despachos = await Despacho.destroy({ where: {} });
    console.log(`  ✓ ${despachos} despachos eliminados`);

    const detalles = await DetalleRemision.destroy({ where: {} });
    console.log(`  ✓ ${detalles} detalles de remisiones eliminados`);

    const remisiones = await Remision.destroy({ where: {} });
    console.log(`  ✓ ${remisiones} remisiones eliminadas`);

    const usuarios = await Usuario.destroy({ where: {} });
    console.log(`  ✓ ${usuarios} usuarios eliminados\n`);

    // Paso 2: Crear nuevos usuarios
    console.log('👤 Creando nuevos usuarios...');

    // Hash para "admin123"
    const hash = '$2b$10$I5d0ggAbCS4oEEGw64IyFuxsVB/Kdom182tlBBZrG7NKxvMXZNRwi';

    const users = [
      {
        nombre: 'Admin',
        username: 'admin',
        rol: 'admin',
        contrasenaHash: hash,
        isActive: true
      },
      {
        nombre: 'Juan Pérez',
        username: 'juan',
        rol: 'employee',
        contrasenaHash: hash,
        isActive: true
      },
      {
        nombre: 'María García',
        username: 'maria',
        rol: 'employee',
        contrasenaHash: hash,
        isActive: true
      }
    ];

    const createdUsers = await Usuario.bulkCreate(users);
    console.log(`✅ ${createdUsers.length} usuarios creados\n`);

    // Paso 3: Mostrar usuarios creados
    console.log('📋 Usuarios en la base de datos:');
    console.log('─'.repeat(75));
    const allUsers = await Usuario.findAll({
      attributes: ['idUsuario', 'nombre', 'username', 'rol', 'isActive'],
      raw: true
    });

    console.log('│ ID │ Nombre               │ Usuario    │ Rol        │ Estado    │');
    console.log('├────┼──────────────────────┼────────────┼────────────┼───────────┤');
    allUsers.forEach(user => {
      const statusEmoji = user.isActive ? '✅ Activo' : '❌ Inactivo';
      console.log(
        `│ ${String(user.idUsuario).padEnd(2)} │ ${user.nombre.padEnd(20)} │ ${user.username.padEnd(10)} │ ${user.rol.padEnd(10)} │ ${statusEmoji.padEnd(9)} │`
      );
    });
    console.log('─'.repeat(75));

    console.log('\n📝 CREDENCIALES DE PRUEBA (Todos usan contraseña: admin123)\n');
    console.log('Usuario Administrativo:');
    console.log('  Username: admin');
    console.log('  Password: admin123\n');
    console.log('Usuarios Empleados:');
    console.log('  Username: juan     | Password: admin123');
    console.log('  Username: maria    | Password: admin123\n');

    await sequelize.close();
    console.log('✅ Proceso completado exitosamente\n');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.sql) console.error('SQL:', error.sql);
    process.exit(1);
  }
}

// Ejecutar
setupUsers();
