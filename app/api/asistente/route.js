import { NextResponse } from 'next/server';
import { supabasePublico } from '@/lib/supabaseServidor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Puente entre el chat de la web y el escenario de Make.
 * Envía al webhook: { mensaje, sesion_id, historial, carta, negocio }.
 * Make debe responder con texto plano o JSON { "respuesta": "..." }.
 */
export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 }); }
  const mensaje = String(body.mensaje || '').trim().slice(0, 500);
  if (!mensaje) return NextResponse.json({ error: 'Escribe un mensaje.' }, { status: 400 });

  const db = supabasePublico();
  const [{ data: ctx, error }, { data: negocio }] = await Promise.all([db.rpc('asistente_contexto'), db.rpc('negocio_publico')]);
  if (error || !ctx?.webhook) {
    return NextResponse.json({ respuesta: 'Nuestro asistente virtual estará disponible muy pronto.' });
  }

  const historial = Array.isArray(body.historial)
    ? body.historial.slice(-10).map((m) => ({ de: m.de === 'yo' ? 'cliente' : 'asistente', texto: String(m.texto || '').slice(0, 1000) }))
    : [];

  try {
    const controlador = new AbortController();
    const t = setTimeout(() => controlador.abort(), 40000);
    const r = await fetch(ctx.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mensaje, sesion_id: String(body.sesion_id || '').slice(0, 64), historial,
        carta: ctx.carta,
        negocio: negocio ? { nombre: negocio.nombre_comercial, direccion: negocio.direccion, costo_delivery: negocio.costo_delivery } : null,
      }),
      signal: controlador.signal,
      cache: 'no-store',
    });
    clearTimeout(t);
    const texto = await r.text();
    if (!r.ok) throw new Error(`Make respondió ${r.status}`);
    let respuesta = texto;
    try {
      const j = JSON.parse(texto);
      respuesta = j.respuesta || j.response || j.message || j.text || texto;
    } catch { /* texto plano */ }
    if (!respuesta || respuesta === 'Accepted') respuesta = 'Recibí tu consulta. En un momento te respondemos.';
    return NextResponse.json({ respuesta: String(respuesta).slice(0, 4000) });
  } catch (err) {
    console.error('[asistente] Error:', err);
    return NextResponse.json({ respuesta: 'El asistente no está disponible en este momento. Intenta nuevamente.' });
  }
}
