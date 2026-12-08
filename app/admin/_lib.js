'use client';
import { createContext, useContext } from 'react';

export const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);

/** Sube una imagen al bucket público "imagenes" y devuelve su URL pública. */
export async function subirImagen(db, archivo, carpeta = 'general') {
  if (!archivo) return null;
  if (archivo.size > 5 * 1024 * 1024) throw new Error('La imagen supera los 5 MB.');
  const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await db.storage.from('imagenes').upload(ruta, archivo, { cacheControl: '31536000', upsert: false, contentType: archivo.type });
  if (error) throw new Error('No se pudo subir la imagen: ' + error.message);
  return db.storage.from('imagenes').getPublicUrl(ruta).data.publicUrl;
}

/** Llama a una API del manager enviando el token de sesión. */
export async function llamarApi(sesion, ruta, cuerpo) {
  const r = await fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion?.access_token}` },
    body: JSON.stringify(cuerpo || {}),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Error en el servidor');
  return data;
}

export function descargarCsv(nombre, filas) {
  if (!filas.length) return;
  const cols = Object.keys(filas[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [cols.join(';'), ...filas.map((f) => cols.map((c) => esc(f[c])).join(';'))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
  URL.revokeObjectURL(url);
}
