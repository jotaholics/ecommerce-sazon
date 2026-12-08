import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Cliente anónimo para el servidor (lectura pública y funciones RPC públicas). */
export function supabasePublico() {
  return createClient(URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }) },
  });
}

/** Cliente que actúa con el token del usuario del manager (respeta RLS). */
export function supabaseConToken(token) {
  return createClient(URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }),
    },
  });
}

/** Verifica que la petición venga de un administrador activo. Devuelve { db, perfil } o null. */
export async function verificarAdmin(request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  const db = supabaseConToken(token);
  const { data, error } = await db.rpc('mi_perfil_admin');
  if (error || !data) return null;
  return { db, perfil: data };
}
