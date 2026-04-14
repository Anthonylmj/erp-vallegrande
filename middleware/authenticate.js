const { Usuario } = require('../models');

/**
 * Middleware to verify user is authenticated
 * Loads user from database and attaches to req.user
 * If no session, redirects to login (for browser) or returns 401 (for API)
 */
const authenticate = async (req, res, next) => {
  try {
    // Check if session exists
    if (!req.session || !req.session.userId) {
      // Check if it's an API call or browser navigation
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'Unauthorized - Please login' });
      }
      return res.redirect('/login.html');
    }

    // Load user from database
    const user = await Usuario.findByPk(req.session.userId);

    if (!user || !user.isActive) {
      // User doesn't exist or is inactive
      req.session.destroy();
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'User not found or inactive' });
      }
      return res.redirect('/login.html');
    }

    // Attach user to request object
    req.user = {
      idUsuario: user.idUsuario,
      nombre: user.nombre,
      username: user.username,
      rol: user.rol
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    if (req.path.startsWith('/api/')) {
      return res.status(500).json({ error: 'Authentication error' });
    }
    res.redirect('/login.html');
  }
};

module.exports = authenticate;
