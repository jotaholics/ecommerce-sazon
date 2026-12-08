'use client';
import { createClient } from '@supabase/supabase-js';

let cliente;

/** Cliente de Supabase para el navegador (guarda la sesión del manager). */
export function supabaseNavegador() {
  if (!cliente) {
    cliente = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'sazon-admin-auth' },
    });
  }
  return cliente;
}
