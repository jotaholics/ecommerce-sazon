import { escaparHtml as e, soles, fechaHora, fecha, ETIQUETA_ENTREGA, ETIQUETA_PAGO } from './formato';

const NOMBRE_REMITENTE = process.env.EMAIL_FROM_NAME || 'SAZÓN EXPRESS';
const SITIO = process.env.NEXT_PUBLIC_SITE_URL || '';

/**
 * Envía un correo. Usa el relay de Google Apps Script (HTTPS) si está configurado;
 * si no, SMTP de Gmail con contraseña de aplicación. Nunca lanza: devuelve { ok, error }.
 */
export async function enviarCorreo({ para, asunto, html, responderA }) {
  const destinatarios = (Array.isArray(para) ? para : [para]).filter(Boolean).join(',');
  if (!destinatarios) return { ok: false, error: 'Sin destinatario' };
  try {
    if (process.env.EMAIL_RELAY_URL) {
      const r = await fetch(process.env.EMAIL_RELAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: process.env.EMAIL_RELAY_SECRET || '',
          to: destinatarios, subject: asunto, htmlBody: html, name: NOMBRE_REMITENTE, replyTo: responderA || '',
        }),
        redirect: 'follow',
        cache: 'no-store',
      });
      const texto = await r.text();
      let json = null;
      try { json = JSON.parse(texto); } catch { /* respuesta no JSON */ }
      if (!r.ok || !json || !json.ok) return { ok: false, error: (json && json.error) || `Relay respondió ${r.status}` };
      return { ok: true };
    }
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      const modulo = await import('nodemailer');
      const nodemailer = modulo.createTransport ? modulo : modulo.default;
      const transporte = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      });
      await transporte.sendMail({
        from: `"${NOMBRE_REMITENTE}" <${process.env.GMAIL_USER}>`,
        to: destinatarios, subject: asunto, html, replyTo: responderA || undefined,
      });
      return { ok: true };
    }
    console.warn('[correo] No hay configuración de correo (EMAIL_RELAY_URL o GMAIL_APP_PASSWORD).');
    return { ok: false, error: 'Correo no configurado' };
  } catch (err) {
    console.error('[correo] Error al enviar:', err);
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}

// ===================== Plantillas =====================

function marco(titulo, cuerpo) {
  return `<!doctype html><html><body style="margin:0;background:#f5f1ec;font-family:Arial,Helvetica,sans-serif;color:#1f1a17">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1ec;padding:24px 0">
  <tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden">
    <tr><td style="background:#C62828;color:#fff;padding:20px 28px;font-size:22px;font-weight:bold;letter-spacing:.5px">SAZÓN EXPRESS</td></tr>
    <tr><td style="padding:28px">
      <h1 style="font-size:20px;margin:0 0 16px">${titulo}</h1>
      ${cuerpo}
    </td></tr>
    <tr><td style="background:#1f1a17;color:#bbb;padding:16px 28px;font-size:12px">
      Este es un correo automático de SAZÓN EXPRESS.${SITIO ? ` <a href="${SITIO}" style="color:#F2A900">${SITIO.replace(/^https?:\/\//, '')}</a>` : ''}
    </td></tr>
  </table></td></tr></table></body></html>`;
}

function tablaItems(items = []) {
  const filas = items.map((i) => `<tr>
      <td style="padding:8px 0;border-bottom:1px solid #eee">${e(i.cantidad)} × ${e(i.nombre)}</td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${soles(i.subtotal)}</td></tr>`).join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${filas}</table>`;
}

function resumenPedido(p) {
  return `
    ${tablaItems(p.items)}
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin-top:8px">
      <tr><td>Subtotal</td><td style="text-align:right">${soles(p.subtotal)}</td></tr>
      <tr><td>Envío</td><td style="text-align:right">${soles(p.costo_envio)}</td></tr>
      <tr><td style="font-weight:bold;font-size:16px;padding-top:6px">Total</td><td style="text-align:right;font-weight:bold;font-size:16px;padding-top:6px">${soles(p.total)}</td></tr>
    </table>
    <p style="font-size:14px;line-height:1.6;margin-top:16px">
      <b>Entrega:</b> ${e(ETIQUETA_ENTREGA[p.tipo_entrega] || p.tipo_entrega)}<br>
      ${p.tipo_entrega === 'delivery' ? `<b>Dirección:</b> ${e(p.direccion || p.direccion_entrega)}${(p.referencia || p.referencia_entrega) ? ` (${e(p.referencia || p.referencia_entrega)})` : ''}<br>` : ''}
      <b>Pago al recibir:</b> ${e(ETIQUETA_PAGO[p.metodo_pago] || p.metodo_pago)}<br>
      ${p.comentarios ? `<b>Comentarios:</b> ${e(p.comentarios)}<br>` : ''}
    </p>`;
}

export function correoPedidoCliente(p) {
  return {
    asunto: `Recibimos tu pedido ${p.numero} – SAZÓN EXPRESS`,
    html: marco(`¡Gracias por tu pedido, ${e(p.nombre)}!`, `
      <p style="font-size:14px;line-height:1.6">Tu pedido <b>${e(p.numero)}</b> fue registrado el ${e(fechaHora(p.fecha))} y está <b>pendiente</b> de atención. Te avisaremos por este medio cuando sea atendido.</p>
      ${resumenPedido(p)}
      <p style="font-size:13px;color:#666">El pago se realiza al recibir o recoger tu pedido.</p>`),
  };
}

export function correoPedidoNegocio(p) {
  return {
    asunto: `Nuevo pedido ${p.numero} – ${soles(p.total)}`,
    html: marco(`Nuevo pedido ${e(p.numero)}`, `
      <p style="font-size:14px;line-height:1.6">
        <b>Cliente:</b> ${e(p.nombre)}<br><b>Correo:</b> ${e(p.email)}<br><b>Teléfono:</b> ${e(p.telefono)}<br>
        <b>Fecha:</b> ${e(fechaHora(p.fecha))}</p>
      ${resumenPedido(p)}
      ${SITIO ? `<p><a href="${SITIO}/admin/pedidos" style="background:#C62828;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Ver en el manager</a></p>` : ''}`),
  };
}

export function correoEstadoPedido(p) {
  const atendido = p.estado === 'atendido';
  return {
    asunto: atendido ? `Tu pedido ${p.numero} fue atendido` : `Tu pedido ${p.numero} fue cancelado`,
    html: marco(atendido ? '¡Tu pedido fue atendido!' : 'Tu pedido fue cancelado', `
      <p style="font-size:14px;line-height:1.6">Hola ${e(p.cliente_nombre)}, ${atendido
        ? `tu pedido <b>${e(p.numero)}</b> fue atendido. ¡Gracias por elegir SAZÓN EXPRESS!`
        : `lamentamos informarte que tu pedido <b>${e(p.numero)}</b> fue cancelado.${p.motivo_cancelacion ? `<br><b>Motivo:</b> ${e(p.motivo_cancelacion)}` : ''}`}</p>
      ${resumenPedido({ ...p, items: (p.pedido_detalle || []).map((d) => ({ nombre: d.producto_nombre, cantidad: d.cantidad, subtotal: d.subtotal })) })}`),
  };
}

function fichaReclamo(r, negocio) {
  const fila = (k, v) => `<tr><td style="padding:6px 8px;background:#faf7f3;width:40%;font-weight:bold;border-bottom:1px solid #eee">${k}</td><td style="padding:6px 8px;border-bottom:1px solid #eee">${v}</td></tr>`;
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border:1px solid #eee">
    ${fila('N.° de hoja', e(r.numero))}
    ${fila('Fecha de registro', e(fechaHora(r.created_at)))}
    ${fila('Proveedor', `${e(negocio.razon_social)} – RUC ${e(negocio.ruc)}<br>${e(negocio.direccion)}`)}
    ${fila('Consumidor', e(r.nombre_completo))}
    ${fila('Documento', `${e(r.tipo_documento)} ${e(r.numero_documento)}`)}
    ${fila('Domicilio', e(r.domicilio))}
    ${fila('Teléfono / Correo', `${e(r.telefono)} / ${e(r.email)}`)}
    ${r.menor_edad ? fila('Padre, madre o apoderado', `${e(r.apoderado_nombre)} ${r.apoderado_documento ? '– ' + e(r.apoderado_documento) : ''}`) : ''}
    ${fila('Bien contratado', `${r.tipo_bien === 'producto' ? 'Producto' : 'Servicio'}: ${e(r.descripcion_bien)}`)}
    ${fila('Monto reclamado', r.monto_reclamado != null ? soles(r.monto_reclamado) : '—')}
    ${fila('Fecha / N.° de pedido', `${r.fecha_pedido ? e(fecha(r.fecha_pedido)) : '—'} / ${e(r.numero_pedido_referencia || '—')}`)}
    ${fila('Tipo', r.tipo === 'reclamo' ? 'Reclamo' : 'Queja')}
    ${fila('Detalle', e(r.detalle).replace(/\n/g, '<br>'))}
    ${fila('Pedido del consumidor', e(r.pedido_consumidor).replace(/\n/g, '<br>'))}
    ${fila('Fecha máxima de respuesta', e(fecha(r.fecha_vencimiento)))}
  </table>`;
}

export function correoReclamoCliente(res) {
  const r = res.reclamo;
  return {
    asunto: `Constancia de tu ${r.tipo} ${res.numero} – Libro de Reclamaciones`,
    html: marco('Hemos recibido tu registro en el Libro de Reclamaciones', `
      <p style="font-size:14px;line-height:1.6">Hola ${e(r.nombre_completo)}, esta es la constancia de tu ${r.tipo}. Te daremos respuesta en un plazo máximo de 15 días hábiles, a más tardar el <b>${e(fecha(res.fecha_vencimiento))}</b>.</p>
      ${fichaReclamo(r, res.negocio)}
      <p style="font-size:12px;color:#666;margin-top:16px">La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.</p>`),
  };
}

export function correoReclamoNegocio(res) {
  const r = res.reclamo;
  return {
    asunto: `Nuevo ${r.tipo} ${res.numero} – vence el ${fecha(res.fecha_vencimiento)}`,
    html: marco(`Nuevo ${r.tipo} en el Libro de Reclamaciones`, `
      <p style="font-size:14px;line-height:1.6">Se registró la hoja <b>${e(res.numero)}</b>. La respuesta debe enviarse a más tardar el <b>${e(fecha(res.fecha_vencimiento))}</b> (15 días hábiles).</p>
      ${fichaReclamo(r, res.negocio)}
      ${SITIO ? `<p style="margin-top:16px"><a href="${SITIO}/admin/reclamos" style="background:#C62828;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Gestionar en el manager</a></p>` : ''}`),
  };
}

export function correoRespuestaReclamo(r, negocio) {
  return {
    asunto: `Respuesta a tu ${r.tipo} ${r.numero} – SAZÓN EXPRESS`,
    html: marco(`Respuesta a tu ${r.tipo} ${e(r.numero)}`, `
      <p style="font-size:14px;line-height:1.6">Hola ${e(r.nombre_completo)}, en atención a tu ${r.tipo} registrado el ${e(fechaHora(r.created_at))}, te informamos lo siguiente:</p>
      <div style="background:#faf7f3;border-left:4px solid #C62828;padding:14px 16px;font-size:14px;line-height:1.6">${e(r.respuesta).replace(/\n/g, '<br>')}</div>
      <p style="font-size:13px;color:#666;margin-top:16px">${e(negocio?.razon_social || 'SAZÓN EXPRESS')} – RUC ${e(negocio?.ruc || '')}</p>`),
  };
}
