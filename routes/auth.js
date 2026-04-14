const express = require('express');
const router = express.Router();
const { Usuario } = require('../models');
const { hashPassword, verifyPassword } = require('../utils/passwordUtils');
const authenticate = require('../middleware/authenticate');

/**
 * POST /api/auth/login
 * Authenticate user with username and password
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        error: 'Username and password are required'
      });
    }

    // Find user by username
    const user = await Usuario.findOne({
      where: { username }
    });

    if (!user) {
      // Don't reveal if user exists (security)
      return res.status(401).json({
        error: 'Invalid username or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'This account has been deactivated'
      });
    }

    // Verify password
    const passwordMatch = await verifyPassword(password, user.contrasenaHash);

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid username or password'
      });
    }

    // Create session
    req.session.userId = user.idUsuario;

    // Return user data (without password)
    return res.json({
      message: 'Login successful',
      user: {
        idUsuario: user.idUsuario,
        nombre: user.nombre,
        username: user.username,
        rol: user.rol
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Error during login'
    });
  }
});

/**
 * POST /api/auth/logout
 * Destroy user session (no middleware needed)
 */
router.post('/logout', async (req, res) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ error: 'Error during logout' });
      }

      // Clear session cookie
      res.clearCookie('connect.sid');
      res.json({ message: 'Logout successful' });
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Error during logout' });
  }
});

/**
 * GET /api/auth/me
 * Get current logged-in user information
 * NO PROTECTION - devuelve 401 si no hay sesión
 */
router.get('/me', async (req, res) => {
  try {
    // Verificar si hay sesión
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Cargar usuario completo del DB
    const { Usuario } = require('../models');
    const user = await Usuario.findByPk(req.session.userId, {
      attributes: ['idUsuario', 'nombre', 'username', 'rol', 'isActive']
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    return res.json({
      user: {
        idUsuario: user.idUsuario,
        nombre: user.nombre,
        username: user.username,
        rol: user.rol
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Error retrieving user information' });
  }
});

module.exports = router;
