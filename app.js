const express = require('express');
const path = require('path');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();
const { sequelize } = require('./models');

const app = express();

// ✅ Middlewares esenciales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// ✅ Importar rutas
const authRoutes = require('./routes/auth');
const clienteRoutes = require('./routes/clientes');
const productoRoutes = require('./routes/productos');
const remisionRoutes = require('./routes/remisiones');
const pdfRoutes = require('./routes/pdf');
const reporteRoutes = require('./routes/reportes');
const despachoRoutes = require('./routes/despachos');
const usuariosRoutes = require('./routes/usuarios');

// ✅ Auth routes (no auth required)
app.use('/api/auth', authRoutes);

// ✅ Ruta raíz - INTELIGENTE (ANTES de express.static)
app.get('/', async (req, res) => {
  // Si tiene sesión válida, redirigir según rol
  if (req.session && req.session.userId) {
    try {
      const { Usuario } = require('./models');
      const user = await Usuario.findByPk(req.session.userId);

      if (!user) {
        // Usuario no existe, redirigir a login
        return res.redirect('/login.html');
      }

      // Según rol, redirigir a diferentes páginas
      if (user.rol === 'admin') {
        // Admin va a dashboard
        return res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
      } else {
        // Empleado va a inventario (productos)
        return res.sendFile(path.join(__dirname, 'frontend', 'productos.html'));
      }
    } catch (error) {
      console.error('Error en ruta /:', error);
      return res.redirect('/login.html');
    }
  } else {
    // Sin sesión, servir login
    return res.sendFile(path.join(__dirname, 'frontend', 'login.html'));
  }
});

// ✅ Permitir acceso a login.html sin autenticación
app.get('/login.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'login.html'));
});

// ✅ Servir archivos estáticos (pero "/" y "/login.html" ya están manejados arriba)
app.use(express.static(path.join(__dirname, 'frontend'), { index: false }));

// ✅ Servir archivos públicos (fotos de perfil, etc)
app.use(express.static(path.join(__dirname, 'public')));

// ✅ Authentication middleware - SOLO para /api/* (excepto /api/auth que ya está)
const authMiddleware = (req, res, next) => {
  // Si es una ruta de autenticación, pasar sin protección
  if (req.path.startsWith('/auth')) {
    return next();
  }
  // Para el resto, aplicar autenticación
  require('./middleware/authenticate')(req, res, next);
};

app.use('/api', authMiddleware);

// ✅ Montar rutas API (protected)
app.use('/api/clientes', clienteRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/remisiones', remisionRoutes);
app.use('/api/reportes', reporteRoutes);
app.use('/api/pdf', pdfRoutes);
app.use("/api/despachos", despachoRoutes);
app.use('/api/usuarios', usuariosRoutes);

// ✅ Sincronización de la base de datos
sequelize.sync({ alter: false })
  .then(() => {
    console.log('✅ Base de datos sincronizada correctamente');
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ Error al sincronizar la base de datos:', err);
  });


