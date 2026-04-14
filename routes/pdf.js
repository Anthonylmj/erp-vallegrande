const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const path = require('path');
const { Remision, Cliente, DetalleRemision, Producto, Usuario } = require('../models');
const authenticate = require('../middleware/authenticate');

const C = {
  azul: '#2c4a7c',
  verde: '#7d8b4d',
  dorado: '#d4a843',
  gris: '#333333',
  grisClaro: '#777777',
  grisBorde: '#cccccc'
};

function drawRect(doc, x, y, w, h, opts = {}) {
  if (opts.fill) doc.rect(x, y, w, h).fill(opts.fill);
  if (opts.stroke) doc.rect(x, y, w, h).lineWidth(opts.lineWidth || 1).strokeColor(opts.stroke).stroke();
}

function drawLine(doc, x1, y1, x2, y2, color, width) {
  doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(width || 1).strokeColor(color).stroke();
}

router.get('/:idRemision', authenticate, async (req, res) => {
  try {
    const remision = await Remision.findByPk(req.params.idRemision, {
      include: [
        { model: Cliente },
        { model: DetalleRemision, include: [Producto] },
        { model: Usuario, foreignKey: 'creadoPor' }
      ]
    });

    if (!remision) return res.status(404).send('Remisión no encontrada');

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=remision_${remision.idRemision}.pdf`);
    doc.pipe(res);

    const pageW = 595.28;
    const pageH = 841.89;
    const mL = 45;
    const mR = 45;
    const cW = pageW - mL - mR;

    // ══════ BORDE DORADO DECORATIVO ══════
    doc.rect(18, 18, pageW - 36, pageH - 36).lineWidth(4).strokeColor(C.dorado).stroke();
    doc.rect(24, 24, pageW - 48, pageH - 48).lineWidth(1).strokeColor(C.dorado).stroke();

    // ══════ ENCABEZADO: Título izquierda + Logo derecha ══════
    doc.fontSize(24).font('Helvetica-Bold').fillColor(C.azul)
      .text('NOTA DE', mL, 42)
      .text('REMISIÓN', mL, 67);

    const logoPath = path.join(__dirname, '../frontend/img/logo_vallegrande.png');
    try {
      doc.image(logoPath, pageW - mR - 140, 38, { width: 125 });
    } catch (err) {
      drawRect(doc, pageW - mR - 145, 38, 135, 50, { stroke: C.azul, lineWidth: 1.5 });
      doc.fontSize(14).font('Helvetica-Bold').fillColor(C.gris)
        .text('PRODUCTOS', pageW - mR - 140, 48, { width: 125, align: 'center' })
        .fontSize(16)
        .text('Vallegrande', pageW - mR - 140, 64, { width: 125, align: 'center' });
    }

    // ══════ BARRA INFO: Remisión No. | Pedido | Fecha ══════
    const barY = 100;
    const barH = 28;
    const c1W = Math.floor(cW / 3);
    const c2W = Math.floor(cW / 3);
    const c3W = cW - c1W - c2W;

    drawRect(doc, mL, barY, c1W, barH, { stroke: C.azul, lineWidth: 1.5 });
    drawRect(doc, mL + c1W, barY, c2W, barH, { stroke: C.azul, lineWidth: 1.5 });
    drawRect(doc, mL + c1W + c2W, barY, c3W, barH, { stroke: C.azul, lineWidth: 1.5 });

    const barTY = barY + 9;
    doc.fontSize(9).font('Helvetica-Bold').fillColor(C.azul)
      .text('Remisión No.', mL + 8, barTY);
    doc.font('Helvetica').fillColor(C.gris)
      .text(`${remision.idRemision}`, mL + 80, barTY);

    doc.font('Helvetica-Bold').fillColor(C.azul)
      .text('Pedido', mL + c1W + 8, barTY);
    doc.font('Helvetica').fillColor(C.gris)
      .text(`${remision.idPedido || '-'}`, mL + c1W + 55, barTY);

    doc.font('Helvetica-Bold').fillColor(C.azul)
      .text('Fecha', mL + c1W + c2W + 8, barTY);
    doc.font('Helvetica').fillColor(C.gris)
      .text(new Date(remision.fechaEmision).toLocaleDateString('es-CO'), mL + c1W + c2W + 48, barTY);

    // ══════ DATOS DEL CLIENTE ══════
    const cliente = remision.Cliente;
    const scY = barY + barH + 14;

    doc.fontSize(13).font('Helvetica-Bold').fillColor(C.verde)
      .text('Datos del cliente:', mL, scY);

    const cdY = scY + 22;
    const lX = mL + 10;
    const vX = mL + 80;
    const lineEnd = mL + 300;
    const rG = 18;

    const campos = [
      { label: 'Nombre:', value: cliente?.nombre || 'No registrado' },
      { label: 'Teléfono:', value: cliente?.telefono || '-' },
      { label: 'Email:', value: cliente?.email || '-' },
      { label: 'Dirección:', value: cliente?.direccion || '-' }
    ];

    campos.forEach((campo, i) => {
      const y = cdY + i * rG;
      doc.fontSize(9).font('Helvetica-Bold').fillColor(C.gris).text(campo.label, lX, y);
      doc.font('Helvetica').fillColor(C.grisClaro).text(campo.value, vX, y, { width: 215 });
      drawLine(doc, vX, y + 12, lineEnd, y + 12, C.azul, 0.6);
    });

    // ══════ TABLA DE PRODUCTOS ══════
    const detalles = await DetalleRemision.findAll({
      where: { idRemision: remision.idRemision },
      include: [Producto]
    });

    const tY = cdY + campos.length * rG + 18;
    const colW = [75, 220, 95, 95];
    const tW = colW.reduce((a, b) => a + b, 0);
    const tX = mL + (cW - tW) / 2;
    const hH = 24;
    const rH = 24;

    // Header
    drawRect(doc, tX, tY, tW, hH, { stroke: C.azul, lineWidth: 1.5 });
    const heads = ['Cantidad', 'Producto', 'Precio', 'Importe'];
    let cx = tX;
    doc.fontSize(10).font('Helvetica-Bold').fillColor(C.azul);
    heads.forEach((h, i) => {
      if (i > 0) drawLine(doc, cx, tY, cx, tY + hH, C.azul, 1.5);
      doc.text(h, cx, tY + 7, { width: colW[i], align: 'center' });
      cx += colW[i];
    });

    // Rows
    let totalSum = 0;
    const minRows = 6;
    const numRows = Math.max(detalles.length, minRows);

    for (let i = 0; i < numRows; i++) {
      const y = tY + hH + i * rH;
      drawRect(doc, tX, y, tW, rH, { stroke: C.azul, lineWidth: 0.5 });

      let rx = tX;
      colW.forEach((w, ci) => {
        if (ci > 0) drawLine(doc, rx, y, rx, y + rH, C.azul, 0.5);
        rx += w;
      });

      if (i < detalles.length) {
        const d = detalles[i];
        const sub = d.cantidad * d.precioUnitario;
        totalSum += sub;
        doc.fontSize(9).font('Helvetica').fillColor(C.gris);
        let px = tX;
        doc.text(d.cantidad.toString(), px, y + 7, { width: colW[0], align: 'center' });
        px += colW[0];
        doc.text(d.Producto?.nombre || 'Producto', px + 8, y + 7, { width: colW[1] - 16 });
        px += colW[1];
        doc.text(`$${parseFloat(d.precioUnitario).toLocaleString('es-CO')}`, px, y + 7, { width: colW[2] - 8, align: 'right' });
        px += colW[2];
        doc.text(`$${sub.toLocaleString('es-CO')}`, px, y + 7, { width: colW[3] - 8, align: 'right' });
      }
    }

    let curY = tY + hH + numRows * rH + 25;

    // ══════ DETALLES + TOTALES ══════
    const detW = cW * 0.52;
    const totW = cW * 0.42;
    const totX = mL + cW - totW;

    // Detalles (observaciones)
    doc.fontSize(12).font('Helvetica-Bold').fillColor(C.verde).text('Detalles:', mL, curY);
    doc.fontSize(9).font('Helvetica').fillColor(C.gris)
      .text(remision.observaciones || '-', mL + 10, curY + 18, { width: detW - 20 });
    drawLine(doc, mL + 10, curY + 38, mL + detW - 10, curY + 38, C.azul, 0.5);
    drawLine(doc, mL + 10, curY + 54, mL + detW - 10, curY + 54, C.azul, 0.5);

    // Totales
    const ivaVal = totalSum * 0.19;
    const granTotal = totalSum + ivaVal;

    drawRect(doc, totX, curY, totW, 65, { stroke: C.azul, lineWidth: 1 });

    const tLabX = totX + 12;
    const tValX = totX + totW - 95;

    doc.fontSize(10).font('Helvetica-Bold').fillColor(C.azul)
      .text('Total', tLabX, curY + 10)
      .text('Impuestos', tLabX, curY + 28)
      .text('Valor total', tLabX, curY + 46);

    doc.fontSize(10).font('Helvetica').fillColor(C.gris)
      .text(`$${totalSum.toLocaleString('es-CO')}`, tValX, curY + 10, { width: 80, align: 'right' })
      .text(`$${ivaVal.toLocaleString('es-CO', { minimumFractionDigits: 0 })}`, tValX, curY + 28, { width: 80, align: 'right' });
    doc.font('Helvetica-Bold').fillColor(C.verde)
      .text(`$${granTotal.toLocaleString('es-CO', { minimumFractionDigits: 0 })}`, tValX, curY + 46, { width: 80, align: 'right' });

    curY += 80;

    // ══════ DATOS DE ENVÍO + MÉTODO DE PAGO ══════
    const bW = cW * 0.47;
    const pagoX = mL + cW - bW;

    // Envío
    drawRect(doc, mL, curY, bW, 70, { stroke: C.azul, lineWidth: 1 });
    doc.fontSize(11).font('Helvetica-Bold').fillColor(C.verde).text('Datos de envío', mL + 10, curY + 8);
    doc.fontSize(9).font('Helvetica').fillColor(C.gris)
      .text(cliente?.direccion || '-', mL + 10, curY + 28, { width: bW - 20 })
      .text(`Tel: ${cliente?.telefono || '-'}`, mL + 10, curY + 44, { width: bW - 20 });

    // Pago
    drawRect(doc, pagoX, curY, bW, 70, { stroke: C.azul, lineWidth: 1 });
    doc.fontSize(11).font('Helvetica-Bold').fillColor(C.verde).text('Método de pago', pagoX + 10, curY + 8);

    const ck1Y = curY + 30;
    const ck2Y = curY + 48;
    const ckS = 10;

    doc.rect(pagoX + 12, ck1Y, ckS, ckS).lineWidth(1).strokeColor(C.azul).stroke();
    doc.fontSize(8).font('Helvetica').fillColor(C.gris).text('Efectivo', pagoX + 26, ck1Y + 1);
    doc.rect(pagoX + bW / 2, ck1Y, ckS, ckS).lineWidth(1).strokeColor(C.azul).stroke();
    doc.text('Cheque', pagoX + bW / 2 + 14, ck1Y + 1);

    doc.rect(pagoX + 12, ck2Y, ckS, ckS).lineWidth(1).strokeColor(C.azul).stroke();
    doc.text('Transferencia', pagoX + 26, ck2Y + 1);
    doc.rect(pagoX + bW / 2, ck2Y, ckS, ckS).lineWidth(1).strokeColor(C.azul).stroke();
    doc.text('Tarjeta crédito o débito', pagoX + bW / 2 + 14, ck2Y + 1);

    curY += 85;

    // ══════ FIRMAS ══════
    const fY = Math.max(curY + 15, 700);
    drawLine(doc, mL + 30, fY, mL + 190, fY, C.grisBorde, 1);
    drawLine(doc, pageW - mR - 190, fY, pageW - mR - 30, fY, C.grisBorde, 1);
    doc.fontSize(9).font('Helvetica').fillColor(C.grisClaro)
      .text('Firma del Cliente', mL + 30, fY + 5, { width: 160, align: 'center' })
      .text('Firma del Vendedor', pageW - mR - 190, fY + 5, { width: 160, align: 'center' });

    // ══════ GENERADO POR ══════
    const genNombre = remision.Usuario?.nombre || 'Sistema';
    const genRol = remision.Usuario?.rol === 'admin' ? 'Administrador' : 'Empleado';
    doc.fontSize(8).font('Helvetica-Bold').fillColor(C.gris)
      .text('Generado por: ', mL, fY + 25, { continued: true })
      .font('Helvetica').text(`${genNombre} (${genRol})`);

    // ══════ PIE DE PÁGINA ══════
    const fechaGen = new Date().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
    doc.fontSize(7).fillColor(C.grisClaro)
      .text(`Documento generado por ERP Vallegrande - ${fechaGen}`, mL, pageH - 45, { width: cW, align: 'center' });

    doc.end();
  } catch (error) {
    console.error('Error al generar PDF:', error);
    res.status(500).send('Error al generar el PDF');
  }
});

module.exports = router;
