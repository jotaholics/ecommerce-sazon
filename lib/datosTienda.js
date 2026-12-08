import { supabasePublico } from './supabaseServidor';

/** Carga todo lo necesario para la web pública. */
export async function cargarTienda() {
  const db = supabasePublico();
  const [contenido, banners, categorias, productos, negocio] = await Promise.all([
    db.from('landing_contenido').select('clave, valor'),
    db.from('banners').select('id, titulo, subtitulo, imagen_url, texto_boton, enlace, orden').eq('activo', true).order('orden'),
    db.from('categorias').select('id, nombre, descripcion, imagen_url, orden').eq('activo', true).order('orden'),
    db.from('productos').select('id, categoria_id, nombre, descripcion, precio, imagen_url, disponible, destacado, orden')
      .eq('activo', true).order('orden').order('nombre'),
    db.rpc('negocio_publico'),
  ]);
  const textos = {};
  (contenido.data || []).forEach((c) => { textos[c.clave] = c.valor; });
  for (const r of [contenido, banners, categorias, productos, negocio]) {
    if (r.error) console.error('[tienda] Error al cargar datos:', r.error.message);
  }
  return {
    textos,
    banners: banners.data || [],
    categorias: categorias.data || [],
    productos: productos.data || [],
    negocio: negocio.data || {},
  };
}

export async function cargarTextos() {
  const db = supabasePublico();
  const [{ data }, negocio] = await Promise.all([
    db.from('landing_contenido').select('clave, valor'),
    db.rpc('negocio_publico'),
  ]);
  const textos = {};
  (data || []).forEach((c) => { textos[c.clave] = c.valor; });
  return { textos, negocio: negocio.data || {} };
}

export function estiloColores(textos) {
  return {
    '--primario': textos.color_primario || '#C62828',
    '--secundario': textos.color_secundario || '#1F1A17',
    '--acento': textos.color_acento || '#F2A900',
  };
}
