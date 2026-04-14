const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Usuario } = require('../models');
const { hashPassword, verifyPassword } = require('../utils/passwordUtils');
const authenticate = require('../middleware/authenticate');

// ===== MULTER CONFIGURATION FOR PROFILE PICTURES =====
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../frontend/img/perfil');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Format: userId_timestamp.ext
    const ext = path.extname(file.originalname);
    const timestamp = Date.now();
    cb(null, `${req.user.idUsuario}_${timestamp}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// ===== ROUTES =====

/**
 * GET /api/config/me
 * Get current user's configuration
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await Usuario.findByPk(req.user.idUsuario, {
      attributes: ['idUsuario', 'nombre', 'username', 'rol', 'fotoPerfil']
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      nombre: user.nombre,
      username: user.username,
      rol: user.rol,
      fotoPerfil: user.fotoPerfil
    });
  } catch (error) {
    console.error('Error getting user config:', error);
    res.status(500).json({ error: 'Error retrieving configuration' });
  }
});

/**
 * PUT /api/config/password
 * Change user password
 */
router.put('/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate inputs
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        error: 'All password fields are required'
      });
    }

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        error: 'New password and confirmation do not match'
      });
    }

    // Validate new password length
    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters'
      });
    }

    // Get user with password hash
    const user = await Usuario.findByPk(req.user.idUsuario);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const passwordMatch = await verifyPassword(currentPassword, user.contrasenaHash);
    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    user.contrasenaHash = hashedPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });

  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Error changing password' });
  }
});

/**
 * POST /api/config/profile-picture
 * Upload user profile picture
 */
router.post('/profile-picture', authenticate, upload.single('profilePicture'), async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Get user
    const user = await Usuario.findByPk(req.user.idUsuario);

    if (!user) {
      // Delete uploaded file if user not found
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });
      return res.status(404).json({ error: 'User not found' });
    }

    // Delete old profile picture if exists
    if (user.fotoPerfil) {
      const oldFilePath = path.join(__dirname, `../frontend${user.fotoPerfil}`);
      fs.unlink(oldFilePath, (err) => {
        if (err) console.log('Old file not found or already deleted:', err.message);
      });
    }

    // Update user with new picture path
    const newPicturePath = `/img/perfil/${req.file.filename}`;
    user.fotoPerfil = newPicturePath;
    await user.save();

    res.json({
      message: 'Profile picture uploaded successfully',
      fotoPerfil: newPicturePath
    });

  } catch (error) {
    console.error('Error uploading profile picture:', error);

    // Handle multer errors
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large. Maximum size is 5MB' });
      }
    }

    // Delete file on error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });
    }

    res.status(500).json({ error: error.message || 'Error uploading profile picture' });
  }
});

module.exports = router;
