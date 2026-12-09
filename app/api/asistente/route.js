import { NextResponse } from 'next/server';
import { supabasePublico } from '@/lib/supabaseServidor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Puente entre el chat de la web y el escenario "Consultor" de Make.
 * Solo responde consultas sobre los productos: no agrega al carrito ni registra pedidos.
 *
 * Envía al webhook (formulario x-www-form-urlencoded, igual que Consultor.html):
 *   pregunta = texto del cliente
 *   fecha    = fecha ISO de la consulta
 * Make responde con texto plano (o JSON { "respuesta": "..." }).
 * La URL del webhook se guarda en Manager → Configuración (configuracion_negocio.webhook_asistente_url).
 */
export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 }); }
  const pregunta = String(body.mensaje || '').trim().slice(0, 500);
  if (!pregunta) return NextResponse.json({ error: 'Escribe un mensaje.' }, { status: 400 });

  const { data: ctx, error } = await supabasePublico().rpc('asistente_contexto');
  if (error || !ctx?.webhook) {
    return NextResponse.json({ respuesta: 'Nuestro asistente virtual estará disponible muy pronto.' });
  }

  try {
    const controlador = new AbortController();
    const t = setTimeout(() => controlador.abort(), 40000);
    const r = await fetch(ctx.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams({ pregunta, fecha: new Date().toISOString() }).toString(),
      signal: controlador.signal,
      cache: 'no-store',
    });
    clearTimeout(t);
    const texto = (await r.text()).trim();
    if (!r.ok) throw new Error(`Make respondió ${r.status}: ${texto.slice(0, 200)}`);
    let respuesta = texto;
    try {
      const j = JSON.parse(texto);
      // Make puede devolver un texto JSON ("...") o un objeto { respuesta: "..." }
      respuesta = typeof j === 'string' ? j : (j?.respuesta || j?.response || j?.message || j?.text || texto);
    } catch { /* texto plano */ }
    respuesta = String(respuesta)
      .replace(/^"([\s\S]*)"$/, '$1') // comillas sobrantes
      .replace(/\\r\\n|\\n/g, '\n')   // saltos de línea escritos como \n
      .replace(/\\"/g, '"')
      .replace(/\r\n/g, '\n')
      .trim();
    if (!respuesta || respuesta === 'Accepted') respuesta = 'No pude obtener una respuesta en este momento. Intenta nuevamente.';
    return NextResponse.json({ respuesta: String(respuesta).slice(0, 4000) });
  } catch (err) {
    console.error('[asistente] Error:', err);
    return NextResponse.json({ respuesta: 'El asistente no está disponible en este momento. Intenta nuevamente.' });
  }
}
