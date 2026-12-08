'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin, subirImagen } from '../_lib';

export default function Landing() {
  const { db } = useAdmin();
  const [pestana, setPestana] = useState('banners');
  return (
    <>
      <div className="admin__titulo">
        <h1>Landing</h1>
        <a className="boton boton--borde boton--chico" href="/" target="_blank" rel="noreferrer">Ver la web ↗</a>
      </div>
      <div className="pestanas">
        <button className={pestana === 'banners' ? 'activa' : ''} onClick={() => setPestana('banners')}>Banners</button>
        <button className={pestana === 'contenido' ? 'activa' : ''} onClick={() => setPestana('contenido')}>Textos, imágenes y colores</button>
      </div>
      {pestana === 'banners' ? <Banners db={db} /> : <Contenido db={db} />}
    </>
  );
}

function SubirImagen({ db, valor, carpeta, onCambio }) {
  const [estado, setEstado] = useState('');
  async function elegir(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setEstado('Subiendo…');
    try { onCambio(await subirImagen(db, archivo, carpeta)); setEstado(''); } catch (err) { setEstado(err.message); }
    e.target.value = '';
  }
  return (
    <div className="subida">
      {valor ? <img src={valor} alt="" /> : <span className="suave">Sin imagen</span>}
      <input type="file" accept="image/*" onChange={elegir} />
      {valor && <button type="button" className="boton boton--borde boton--chico" onClick={() => onCambio('')}>Quitar</button>}
      {estado && <small className="suave">{estado}</small>}
    </div>
  );
}

function Banners({ db }) {
  const [lista, setLista] = useState([]);
  const [msg, setMsg] = useState(null);
  const cargar = useCallback(async () => {
    const { data } = await db.from('banners').select('*').order('orden');
    setLista(data || []);
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);

  const cambiar = (id, k, v) => setLista((l) => l.map((b) => (b.id === id ? { ...b, [k]: v, _cambio: true } : b)));

  async function guardar(b) {
    const datos = { titulo: b.titulo, subtitulo: b.subtitulo || null, imagen_url: b.imagen_url || null, texto_boton: b.texto_boton || null, enlace: b.enlace || null, orden: Number(b.orden) || 0, activo: !!b.activo };
    if (!datos.titulo?.trim()) return setMsg({ tipo: 'error', texto: 'El banner necesita un título.' });
    const { error } = b.id > 0 ? await db.from('banners').update(datos).eq('id', b.id) : await db.from('banners').insert(datos);
    setMsg(error ? { tipo: 'error', texto: error.message } : { tipo: 'ok', texto: 'Banner guardado.' });
    if (!error) cargar();
  }
  async function eliminar(b) {
    if (b.id < 0) return setLista((l) => l.filter((x) => x.id !== b.id));
    if (!window.confirm('¿Eliminar este banner?')) return;
    const { error } = await db.from('banners').delete().eq('id', b.id);
    setMsg(error ? { tipo: 'error', texto: error.message } : { tipo: 'ok', texto: 'Banner eliminado.' });
    cargar();
  }

  return (
    <>
      {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
      <p className="suave">Los banners rotan automáticamente en la cabecera. Tamaño recomendado: 1920 × 700 px. Sin imagen se muestra un fondo con los colores de la marca.</p>
      {lista.map((b) => (
        <div key={b.id} className="panel-admin" style={{ marginBottom: 14 }}>
          <div className="formulario-admin">
            <label className="campo"><span>Título *</span><input value={b.titulo || ''} onChange={(e) => cambiar(b.id, 'titulo', e.target.value)} /></label>
            <label className="campo"><span>Subtítulo</span><input value={b.subtitulo || ''} onChange={(e) => cambiar(b.id, 'subtitulo', e.target.value)} /></label>
            <label className="campo"><span>Texto del botón</span><input value={b.texto_boton || ''} onChange={(e) => cambiar(b.id, 'texto_boton', e.target.value)} /></label>
            <label className="campo"><span>Enlace del botón</span><input value={b.enlace || ''} onChange={(e) => cambiar(b.id, 'enlace', e.target.value)} placeholder="#platos o https://…" /></label>
            <label className="campo"><span>Orden</span><input type="number" value={b.orden} onChange={(e) => cambiar(b.id, 'orden', e.target.value)} /></label>
            <label className="interruptor"><input type="checkbox" checked={b.activo} onChange={(e) => cambiar(b.id, 'activo', e.target.checked)} /> Visible</label>
            <div className="campo campo--ancho"><span>Imagen</span><SubirImagen db={db} valor={b.imagen_url} carpeta="banners" onCambio={(u) => cambiar(b.id, 'imagen_url', u)} /></div>
          </div>
          <div className="acciones">
            <button className="boton boton--chico" onClick={() => guardar(b)}>{b._cambio ? 'Guardar cambios' : 'Guardar'}</button>
            <button className="boton boton--peligro boton--chico" onClick={() => eliminar(b)}>Eliminar</button>
          </div>
        </div>
      ))}
      <button className="boton boton--borde" onClick={() => setLista((l) => [...l, { id: -Date.now(), titulo: '', subtitulo: '', imagen_url: '', texto_boton: 'Ver la carta', enlace: '#platos', orden: l.length + 1, activo: true, _cambio: true }])}>+ Agregar banner</button>
    </>
  );
}

function Contenido({ db }) {
  const [items, setItems] = useState([]);
  const [cambios, setCambios] = useState({});
  const [msg, setMsg] = useState(null);
  const cargar = useCallback(async () => {
    const { data } = await db.from('landing_contenido').select('*').order('seccion').order('orden');
    setItems(data || []); setCambios({});
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);

  const valor = (it) => (it.clave in cambios ? cambios[it.clave] : it.valor ?? '');
  const poner = (clave, v) => setCambios((c) => ({ ...c, [clave]: v }));

  async function guardar() {
    const claves = Object.keys(cambios);
    for (const clave of claves) {
      const { error } = await db.from('landing_contenido').update({ valor: cambios[clave] === '' ? null : cambios[clave] }).eq('clave', clave);
      if (error) return setMsg({ tipo: 'error', texto: error.message });
    }
    setMsg({ tipo: 'ok', texto: `${claves.length} cambio(s) guardado(s). Ya se ven en la web.` });
    cargar();
  }

  const secciones = [...new Set(items.map((i) => i.seccion))];
  const nCambios = Object.keys(cambios).length;
  return (
    <>
      {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
      {secciones.map((s) => (
        <div key={s} className="panel-admin" style={{ marginBottom: 14 }}>
          <h3>{s}</h3>
          <div className="formulario-admin">
            {items.filter((i) => i.seccion === s).map((it) => (
              <div key={it.clave} className={`campo ${it.tipo === 'texto_largo' || it.tipo === 'imagen' ? 'campo--ancho' : ''}`}>
                <span>{it.etiqueta}</span>
                {it.tipo === 'texto_largo' && <textarea className="entrada" rows={it.clave === 'privacidad_texto' ? 10 : 3} value={valor(it)} onChange={(e) => poner(it.clave, e.target.value)}
                  placeholder={it.clave === 'privacidad_texto' ? 'Déjalo vacío para usar el texto base (Ley 29733) generado con los datos del negocio.' : ''} />}
                {(it.tipo === 'texto' || it.tipo === 'url') && <input className="entrada" value={valor(it)} onChange={(e) => poner(it.clave, e.target.value)} placeholder={it.tipo === 'url' ? 'https://…' : ''} />}
                {it.tipo === 'color' && (
                  <div className="subida"><input type="color" value={valor(it) || '#000000'} onChange={(e) => poner(it.clave, e.target.value)} /><input className="entrada" style={{ maxWidth: 140 }} value={valor(it)} onChange={(e) => poner(it.clave, e.target.value)} /></div>
                )}
                {it.tipo === 'imagen' && <SubirImagen db={db} valor={valor(it)} carpeta="landing" onCambio={(u) => poner(it.clave, u)} />}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="acciones" style={{ position: 'sticky', bottom: 0, background: '#F6F4F1', padding: '12px 0' }}>
        <button className="boton" disabled={!nCambios} onClick={guardar}>Guardar {nCambios ? `(${nCambios})` : ''}</button>
        {nCambios > 0 && <button className="boton boton--borde" onClick={() => setCambios({})}>Descartar</button>}
      </div>
    </>
  );
}
