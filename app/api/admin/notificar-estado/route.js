import { NextResponse } from 'next/server';
import { verificarAdmin } from '@/lib/supabaseServidor';
import { enviarCorreo, correoEstadoPedido } from '@/lib/correo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const admin = await verificarAdmin(request);
  if (!admin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { pedido_id } = await request.json().catch(() => ({}));
  const { data: p, error } = await admin.db.from('pedidos').select('*, pedido_detalle(*)').eq('id', pedido_id).single();
  if (error || !p) return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
  if (p.estado === 'pendiente') return NextResponse.json({ ok: false, error: 'El pedido está pendiente' });
  if (p.es_demo) return NextResponse.json({ ok: false, error: 'pedido de demostración, no se envía correo' });
  const { data: cfg } = await admin.db.from('configuracion_negocio').select('email_notificaciones_pedidos').eq('id', 1).single();
  const c = correoEstadoPedido(p);
  const r = await enviarCorreo({ para: p.cliente_email, asunto: c.asunto, html: c.html, responderA: cfg?.email_notificaciones_pedidos });
  return NextResponse.json(r);
}
