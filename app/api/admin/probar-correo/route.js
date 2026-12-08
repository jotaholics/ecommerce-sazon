import { NextResponse } from 'next/server';
import { verificarAdmin } from '@/lib/supabaseServidor';
import { enviarCorreo } from '@/lib/correo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const admin = await verificarAdmin(request);
  if (!admin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const modo = process.env.EMAIL_RELAY_URL ? 'Google Apps Script' : process.env.GMAIL_APP_PASSWORD ? 'SMTP Gmail' : 'sin configurar';
  const r = await enviarCorreo({
    para: admin.perfil.email,
    asunto: 'Prueba de correo – Manager SAZÓN EXPRESS',
    html: `<p>¡Funciona! Este es un correo de prueba enviado desde el manager (${modo}).</p>`,
  });
  return NextResponse.json({ ...r, modo });
}
