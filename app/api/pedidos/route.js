import { NextResponse } from 'next/server';
import { supabasePublico } from '@/lib/supabaseServidor';
import { enviarCorreo, correoPedidoCliente, correoPedidoNegocio } from '@/lib/correo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const recortar = (v, n) => (typeof v === 'string' ? v.slice(0, n) : v);

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 }); }

  const items = Array.isArray(body.items) ? body.items.slice(0, 60).map((i) => ({
    producto_id: Number(i.producto_id), cantidad: Number(i.cantidad),
  })) : [];

  const payload = {
    nombre: recortar(body.nombre, 120), email: recortar(body.email, 120), telefono: recortar(body.telefono, 20),
    tipo_entrega: body.tipo_entrega, direccion: recortar(body.direccion, 200), referencia: recortar(body.referencia, 200),
    metodo_pago: body.metodo_pago, comentarios: recortar(body.comentarios, 500),
    acepta_politica: !!body.acepta_politica, acepta_promociones: !!body.acepta_promociones, items,
  };

  const db = supabasePublico();
  const { data, error } = await db.rpc('crear_pedido', { p: payload });
  if (error) {
    const mensaje = error.code === 'P0001' ? error.message : 'No pudimos registrar tu pedido. Intenta nuevamente.';
    if (error.code !== 'P0001') console.error('[pedidos] Error:', error);
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }

  const cliente = correoPedidoCliente(data);
  const negocio = correoPedidoNegocio(data);
  const [rCliente] = await Promise.all([
    enviarCorreo({ para: data.email, asunto: cliente.asunto, html: cliente.html, responderA: data.negocio?.email_notificaciones }),
    enviarCorreo({ para: data.negocio?.email_notificaciones, asunto: negocio.asunto, html: negocio.html, responderA: data.email }),
  ]);

  return NextResponse.json({ numero: data.numero, total: data.total, correo_enviado: rCliente.ok });
}
