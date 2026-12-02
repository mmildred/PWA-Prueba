/**
 * Genera y descarga un comprobante digital de pago en formato PNG
 * (con respaldo automático en texto plano si el navegador no soporta canvas).
 */
export const descargarComprobante = (transaccion, extras = {}) => {
  if (!transaccion) return;

  const folio = transaccion.folio || 'SIN-FOLIO';
  const folioCorto = folio.slice(0, 12);
  const servicio = extras.nombreProducto || transaccion.nombreProducto || 'Pago de Servicio';
  const referencia = extras.referencia || transaccion.referencia || 'N/A';
  const monto = Number(transaccion.monto || 0).toFixed(2);
  const estatus = transaccion.estatus || 'PROCESADA';
  const fecha = transaccion.fechaHora
    ? new Date(transaccion.fechaHora).toLocaleString('es-MX')
    : new Date().toLocaleString('es-MX');

  const filas = [
    ['Folio de Operación', folio],
    ...(transaccion.folioProveedor ? [['Folio Proveedor', transaccion.folioProveedor]] : []),
    ...(transaccion.autorizacionProveedor ? [['Autorización', transaccion.autorizacionProveedor]] : []),
    ['Servicio Pagado', servicio],
    ['Referencia', referencia],
    ...(transaccion.numeroCuenta ? [['Cuenta de Débito', transaccion.numeroCuenta]] : []),
    ['Fecha y Hora', fecha],
    ...(transaccion.saldoAnterior != null
      ? [['Saldo Anterior', `$${Number(transaccion.saldoAnterior).toFixed(2)} MXN`]]
      : []),
    ...(transaccion.saldoPosterior != null
      ? [['Saldo Posterior', `$${Number(transaccion.saldoPosterior).toFixed(2)} MXN`]]
      : []),
  ];

  const descargarTextoFallback = () => {
    const lineas = [
      '================================================',
      '           GESTO PAGO - COMPROBANTE             ',
      '================================================',
      `Estatus: ${estatus}`,
      `Importe: $${monto} MXN`,
      '------------------------------------------------',
      ...filas.map(([k, v]) => `${k}: ${v}`),
      ...(transaccion.motivoFalla ? ['------------------------------------------------', `Detalle: ${transaccion.motivoFalla}`] : []),
      '================================================',
      'Documento generado por Plataforma Gesto Pago',
    ];
    const blob = new Blob([lineas.join('\n')], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `Recibo_GestoPago_${folioCorto}.txt`);
  };

  try {
    const width = 760;
    const rowHeight = 42;
    const extraHeight = transaccion.motivoFalla ? 56 : 0;
    const height = 340 + filas.length * rowHeight + extraHeight;

    const canvas = document.createElement('canvas');
    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      descargarTextoFallback();
      return;
    }
    ctx.scale(dpr, dpr);

    // Fondo
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Encabezado degradado
    const grad = ctx.createLinearGradient(0, 0, width, 120);
    grad.addColorStop(0, '#0369A1');
    grad.addColorStop(1, '#0284C7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, 120);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('Gesto Pago', 40, 56);

    ctx.fillStyle = '#E0F2FE';
    ctx.font = '15px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('Comprobante Digital de Pago de Servicios', 40, 84);

    // Badge de estatus
    const esExito = estatus === 'COMPLETADA';
    const esPendiente = estatus === 'PENDIENTE_CONCILIACION';
    const badgeBg = esExito ? '#DCFCE7' : esPendiente ? '#FEF3C7' : '#FFE4E6';
    const badgeColor = esExito ? '#15803D' : esPendiente ? '#B45309' : '#BE123C';
    const badgeLabel = esExito
      ? 'TRANSACCIÓN EXITOSA'
      : esPendiente
      ? 'PENDIENTE DE CONCILIACIÓN'
      : estatus;

    ctx.font = 'bold 13px system-ui, -apple-system, Segoe UI, sans-serif';
    const badgeTextWidth = ctx.measureText(badgeLabel).width;
    const badgeW = badgeTextWidth + 32;
    const badgeX = (width - badgeW) / 2;

    roundRect(ctx, badgeX, 144, badgeW, 30, 15);
    ctx.fillStyle = badgeBg;
    ctx.fill();

    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.fillText(badgeLabel, width / 2, 164);

    // Monto
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 42px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`$${monto} MXN`, width / 2, 224);

    ctx.fillStyle = '#64748B';
    ctx.font = '15px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(servicio, width / 2, 250);

    // Línea separadora
    ctx.textAlign = 'left';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(40, 276);
    ctx.lineTo(width - 40, 276);
    ctx.stroke();

    // Filas de detalle
    let y = 312;
    filas.forEach(([label, value]) => {
      ctx.fillStyle = '#64748B';
      ctx.font = '15px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${label}:`, 44, y);

      ctx.fillStyle = label === 'Autorización' || label === 'Saldo Posterior' ? '#047857' : '#0F172A';
      ctx.font = 'bold 15px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      const textoValor = String(value).length > 38 ? `${String(value).slice(0, 35)}...` : String(value);
      ctx.fillText(textoValor, width - 44, y);

      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(44, y + 14);
      ctx.lineTo(width - 44, y + 14);
      ctx.stroke();

      y += rowHeight;
    });

    if (transaccion.motivoFalla) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#BE123C';
      ctx.font = 'bold 14px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(`Detalle: ${transaccion.motivoFalla}`, 44, y + 10);
      y += extraHeight;
    }

    // Pie de página
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '12px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('Comprobante oficial emitido por la Plataforma de Pagos Gesto Pago', width / 2, height - 22);

    canvas.toBlob((blob) => {
      if (blob) {
        triggerDownload(blob, `Recibo_GestoPago_${folioCorto}.png`);
      } else {
        descargarTextoFallback();
      }
    }, 'image/png');
  } catch {
    descargarTextoFallback();
  }
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
