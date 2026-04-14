const express = require('express');
const router = express.Router();
const { Cliente } = require('../models');
const { body, validationResult } = require('express-validator');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// ✅ Listar clientes (permitido para todos)
router.get('/', authenticate, async (req, res) => {
  try {
    const clientes = await Cliente.findAll();
    res.json(clientes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Crear cliente (ADMIN ONLY)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  body('nombre').notEmpty().withMessage('El nombre es obligatorio'),
  body('identificacion').notEmpty().withMessage('La identificación es obligatoria'),
  async (req, res) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const data = req.body;

      // FORZAR tipoCliente
      data.tipoCliente = "Nuevo";

      const cliente = await Cliente.create(data);

      res.status(201).json({
        message: 'Cliente creado correctamente',
        cliente
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

module.exports = router;
