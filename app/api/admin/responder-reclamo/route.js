import { NextResponse } from 'next/server';
import { verificarAdmin } from '@/lib/supabaseServidor';
import { enviarCorreo, correoRespuestaReclamo } from '@/lib/correo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const admin = await verificarAdmin(request);
  if (!admin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { reclamo_id } = await request.json().catch(() => ({}));
  const [{ data: r, error }, { data: cfg }] = await Promise.all([
    admin.db.from('reclamos').select('*').eq('id', reclamo_id).single(),
    admin.db.from('configuracion_negocio').select('razon_social, ruc, email_reclamos').eq('id', 1).single(),
  ]);
  if (error || !r) return NextResponse.json({ error: 'Reclamo no encontrado' }, { status: 404 });
  if (!r.respuesta) return NextResponse.json({ ok: false, error: 'El reclamo no tiene respuesta' });
  const c = correoRespuestaReclamo(r, cfg);
  const resultado = await enviarCorreo({ para: [r.email], asunto: c.asunto, html: c.html, responderA: cfg?.email_reclamos });
  // Copia al encargado del libro de reclamaciones
  if (resultado.ok && cfg?.email_reclamos) {
    await enviarCorreo({ para: cfg.email_reclamos, asunto: `[Copia] ${c.asunto}`, html: c.html });
  }
  return NextResponse.json(resultado);
}
