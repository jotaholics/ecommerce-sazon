import { NextResponse } from 'next/server';
import { supabasePublico } from '@/lib/supabaseServidor';
import { enviarCorreo, correoReclamoCliente, correoReclamoNegocio } from '@/lib/correo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CAMPOS = {
  nombre_completo: 150, tipo_documento: 10, numero_documento: 20, domicilio: 250, telefono: 20, email: 120,
  apoderado_nombre: 150, apoderado_documento: 20, tipo_bien: 10, monto_reclamado: 15, descripcion_bien: 500,
  fecha_pedido: 10, numero_pedido_referencia: 30, tipo: 10, detalle: 3000, pedido_consumidor: 2000,
};

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 }); }

  const p = {};
  for (const [k, max] of Object.entries(CAMPOS)) {
    if (body[k] !== undefined && body[k] !== null) p[k] = String(body[k]).slice(0, max);
  }
  p.menor_edad = !!body.menor_edad;
  p.acepta_politica = !!body.acepta_politica;
  p.acepta_promociones = !!body.acepta_promociones;

  const db = supabasePublico();
  const { data, error } = await db.rpc('crear_reclamo', { p });
  if (error) {
    const mensaje = error.code === 'P0001' ? error.message : 'No pudimos registrar tu reclamo. Revisa los datos e intenta nuevamente.';
    if (error.code !== 'P0001') console.error('[reclamos] Error:', error);
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }

  const cliente = correoReclamoCliente(data);
  const negocio = correoReclamoNegocio(data);
  const [rCliente] = await Promise.all([
    enviarCorreo({ para: data.reclamo.email, asunto: cliente.asunto, html: cliente.html, responderA: data.negocio?.email_reclamos }),
    enviarCorreo({ para: data.negocio?.email_reclamos, asunto: negocio.asunto, html: negocio.html, responderA: data.reclamo.email }),
  ]);

  return NextResponse.json({ numero: data.numero, fecha_vencimiento: data.fecha_vencimiento, correo_enviado: rCliente.ok });
}
