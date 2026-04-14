const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Usuario } = require('../models');
const { verifyPassword, hashPassword } = require('../utils/passwordUtils');
const authenticate = require('../middleware/authenticate');

// Crear directorio de uploads si no existe
const uploadDir = path.join(__dirname, '../public/uploads/profile-pictures');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configurar multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user.idUsuario;
    const ext = path.extname(file.originalname);
    const filename = `user_${userId}_${Date.now()}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  }
});

/**
 * POST /api/usuarios/cambiar-contrasena
 */
router.post('/cambiar-contrasena', authenticate, async (req, res) => {
  try {
    const { contrasenaActual, contraseñaNueva } = req.body;

    if (!contrasenaActual || !contraseñaNueva) {
      return res.status(400).json({
        error: 'Se requieren contraseña actual y nueva'
      });
    }

    if (contraseñaNueva.length < 6) {
      return res.status(400).json({
        error: 'La nueva contraseña debe tener al menos 6 caracteres'
      });
    }

    const user = await Usuario.findByPk(req.user.idUsuario);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const isValid = await verifyPassword(contrasenaActual, user.contrasenaHash);
    if (!isValid) {
      return res.status(401).json({
        error: 'La contraseña actual es incorrecta'
      });
    }

    const newHash = await hashPassword(contraseñaNueva);
    await user.update({ contrasenaHash: newHash });

    return res.json({ message: 'Contraseña cambiada exitosamente' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Error al cambiar la contraseña' });
  }
});

/**
 * POST /api/usuarios/foto-perfil
 */
router.post('/foto-perfil', authenticate, upload.single('fotoPerfil'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó archivo' });
    }

    const user = await Usuario.findByPk(req.user.idUsuario);
    if (!user) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (user.fotoPerfil) {
      const oldPath = path.join(__dirname, '..', user.fotoPerfil);
      fs.unlink(oldPath, (err) => {
        if (err) console.error('Error deleting old photo:', err);
      });
    }

    const fotoPath = `/uploads/profile-pictures/${req.file.filename}`;
    await user.update({ fotoPerfil: fotoPath });

    return res.json({
      message: 'Foto actualizada',
      fotoPerfil: fotoPath
    });
  } catch (error) {
    console.error('Error uploading photo:', error);
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });
    }
    res.status(500).json({ error: 'Error al subir foto' });
  }
});

module.exports = router;
