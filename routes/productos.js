const express = require('express');
const router = express.Router();
const { Producto } = require('../models');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// ✅ Obtener todos los productos (permitido para todos)
router.get('/', authenticate, async (req, res) => {
  try {
    const productos = await Producto.findAll();
    res.json(productos);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

// ✅ Crear producto (ADMIN ONLY)
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const producto = await Producto.create(req.body);
    res.status(201).json(producto);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear producto' });
  }
});

// ✅ Actualizar producto (ADMIN ONLY)
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    await producto.update(req.body);
    res.json({ message: 'Producto actualizado correctamente' });
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar producto' });
  }
});

// ✅ Eliminar producto (ADMIN ONLY)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    await producto.destroy();
    res.json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

module.exports = router;
