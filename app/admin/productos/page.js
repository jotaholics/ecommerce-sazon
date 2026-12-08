'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAdmin, subirImagen } from '../_lib';
import { soles, EMOJI_CATEGORIA } from '@/lib/formato';
import Importar from './Importar';

const PRODUCTO_VACIO = { id: null, categoria_id: '', nombre: '', descripcion: '', precio: '', preparacion: '', alergenos: '', tiempo_preparacion_min: '', imagen_url: '', disponible: true, destacado: false, activo: true, orden: 0 };
const CATEGORIA_VACIA = { id: null, nombre: '', descripcion: '', imagen_url: '', orden: 0, activo: true };

export default function Productos() {
  const { db } = useAdmin();
  const [pestana, setPestana] = useState('productos');
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtro, setFiltro] = useState({ texto: '', categoria: '' });
  const [editando, setEditando] = useState(null);
  const [editCat, setEditCat] = useState(null);
  const [msg, setMsg] = useState(null);

  const cargar = useCallback(async () => {
    const [p, c] = await Promise.all([
      db.from('productos').select('*').order('categoria_id').order('orden').order('nombre'),
      db.from('categorias').select('*').order('orden'),
    ]);
    setProductos(p.data || []); setCategorias(c.data || []);
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);

  const catPorId = useMemo(() => Object.fromEntries(categorias.map((c) => [c.id, c])), [categorias]);
  const t = filtro.texto.trim().toLowerCase();
  const visibles = productos.filter((p) => (!filtro.categoria || String(p.categoria_id) === filtro.categoria) &&
    (!t || p.nombre.toLowerCase().includes(t) || String(p.id) === t));

  async function alternar(p, campo) {
    const { error } = await db.from('productos').update({ [campo]: !p[campo] }).eq('id', p.id);
    if (error) return setMsg({ tipo: 'error', texto: error.message });
    setProductos((lista) => lista.map((x) => (x.id === p.id ? { ...x, [campo]: !p[campo] } : x)));
  }

  return (
    <>
      <div className="admin__titulo">
        <h1>Productos</h1>
        {pestana === 'productos' && <button className="boton" onClick={() => setEditando({ ...PRODUCTO_VACIO, categoria_id: categorias[0]?.id || '' })}>+ Nuevo producto</button>}
        {pestana === 'categorias' && <button className="boton" onClick={() => setEditCat({ ...CATEGORIA_VACIA, orden: categorias.length + 1 })}>+ Nueva categoría</button>}
      </div>
      <div className="pestanas">
        <button className={pestana === 'productos' ? 'activa' : ''} onClick={() => setPestana('productos')}>Productos ({productos.length})</button>
        <button className={pestana === 'categorias' ? 'activa' : ''} onClick={() => setPestana('categorias')}>Categorías ({categorias.length})</button>
        <button className={pestana === 'importar' ? 'activa' : ''} onClick={() => setPestana('importar')}>Importar Excel / CSV</button>
      </div>
      {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}

      {pestana === 'productos' && (
        <>
          <div className="barra-filtros">
            <input className="entrada" placeholder="Buscar por nombre o ID" value={filtro.texto} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} />
            <select className="entrada" value={filtro.categoria} onChange={(e) => setFiltro({ ...filtro, categoria: e.target.value })}>
              <option value="">Todas las categorías</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <span className="suave">{visibles.length} productos · Preparación, alérgenos y tiempo no se muestran en la web.</span>
          </div>
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead><tr><th>ID</th><th></th><th>Producto</th><th>Categoría</th><th className="num">Precio</th><th className="num">Tiempo</th><th>Alérgenos</th><th>Disponible</th><th>Destacado</th><th>Visible</th></tr></thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.id}>
                    <td className="suave">{p.id}</td>
                    <td>{p.imagen_url ? <img src={p.imagen_url} alt="" className="miniatura" /> : <span className="miniatura">{EMOJI_CATEGORIA(catPorId[p.categoria_id]?.nombre)}</span>}</td>
                    <td className="clic" style={{ cursor: 'pointer' }} onClick={() => setEditando({ ...p })}><b>{p.nombre}</b><br /><span className="suave">{p.descripcion}</span></td>
                    <td>{p.categoria_id} · {catPorId[p.categoria_id]?.nombre}</td>
                    <td className="num">{soles(p.precio)}</td>
                    <td className="num">{p.tiempo_preparacion_min != null ? `${p.tiempo_preparacion_min} min` : '—'}</td>
                    <td className="suave" style={{ maxWidth: 180 }}>{p.alergenos || '—'}</td>
                    <td><label className="interruptor"><input type="checkbox" checked={p.disponible} onChange={() => alternar(p, 'disponible')} />{p.disponible ? 'Sí' : 'Agotado'}</label></td>
                    <td><input type="checkbox" checked={p.destacado} onChange={() => alternar(p, 'destacado')} aria-label="Destacado" /></td>
                    <td><input type="checkbox" checked={p.activo} onChange={() => alternar(p, 'activo')} aria-label="Visible en la web" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pestana === 'categorias' && (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>ID</th><th></th><th>Categoría</th><th className="num">Orden</th><th className="num">Productos</th><th>Visible</th><th></th></tr></thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id}>
                  <td className="suave">{c.id}</td>
                  <td>{c.imagen_url ? <img src={c.imagen_url} alt="" className="miniatura" /> : <span className="miniatura">{EMOJI_CATEGORIA(c.nombre)}</span>}</td>
                  <td><b>{c.nombre}</b><br /><span className="suave">{c.descripcion}</span></td>
                  <td className="num">{c.orden}</td>
                  <td className="num">{productos.filter((p) => p.categoria_id === c.id).length}</td>
                  <td>{c.activo ? 'Sí' : 'No'}</td>
                  <td><button className="boton boton--borde boton--chico" onClick={() => setEditCat({ ...c })}>Editar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pestana === 'importar' && <Importar db={db} categorias={categorias} productos={productos} onTerminado={cargar} />}

      {editando && <FormProducto db={db} inicial={editando} categorias={categorias} onCerrar={() => setEditando(null)} onGuardado={(t) => { setEditando(null); setMsg({ tipo: 'ok', texto: t }); cargar(); }} />}
      {editCat && <FormCategoria db={db} inicial={editCat} onCerrar={() => setEditCat(null)} onGuardado={(t) => { setEditCat(null); setMsg({ tipo: 'ok', texto: t }); cargar(); }} />}
    </>
  );
}

function CampoImagen({ db, valor, carpeta, onCambio }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  async function elegir(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendo(true); setError('');
    try { onCambio(await subirImagen(db, archivo, carpeta)); } catch (err) { setError(err.message); }
    setSubiendo(false);
  }
  return (
    <div className="campo campo--ancho">
      <span>Imagen</span>
      <div className="subida">
        {valor ? <img src={valor} alt="" /> : <span className="suave">Sin imagen</span>}
        <input type="file" accept="image/*" onChange={elegir} disabled={subiendo} />
        {valor && <button type="button" className="boton boton--borde boton--chico" onClick={() => onCambio('')}>Quitar</button>}
      </div>
      {subiendo && <small className="suave">Subiendo…</small>}
      {error && <small className="error">{error}</small>}
    </div>
  );
}

function FormProducto({ db, inicial, categorias, onCerrar, onGuardado }) {
  const [f, setF] = useState(inicial);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const c = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    if (!f.nombre.trim()) return setError('El nombre es obligatorio.');
    if (!f.categoria_id) return setError('Selecciona una categoría.');
    if (!(Number(f.precio) > 0)) return setError('El precio debe ser mayor a 0.');
    const datos = {
      categoria_id: Number(f.categoria_id), nombre: f.nombre.trim(), descripcion: f.descripcion?.trim() || null,
      precio: Number(f.precio), preparacion: f.preparacion?.trim() || null, alergenos: f.alergenos?.trim() || null,
      tiempo_preparacion_min: f.tiempo_preparacion_min === '' || f.tiempo_preparacion_min == null ? null : Number(f.tiempo_preparacion_min),
      imagen_url: f.imagen_url || null, disponible: !!f.disponible, destacado: !!f.destacado, activo: !!f.activo, orden: Number(f.orden) || 0,
    };
    setGuardando(true);
    const { error: err } = f.id ? await db.from('productos').update(datos).eq('id', f.id) : await db.from('productos').insert(datos);
    setGuardando(false);
    if (err) return setError(err.code === '23505' ? 'Ya existe un producto con ese nombre.' : err.message);
    onGuardado(f.id ? 'Producto actualizado.' : 'Producto creado.');
  }

  async function eliminar() {
    if (!window.confirm(`¿Eliminar "${f.nombre}"? Si tiene pedidos, solo podrás ocultarlo.`)) return;
    const { error: err } = await db.from('productos').delete().eq('id', f.id);
    if (err) return setError(err.code === '23503' ? 'Este producto tiene pedidos registrados: desmarca "Visible en la web" para ocultarlo.' : err.message);
    onGuardado('Producto eliminado.');
  }

  return (
    <div className="modal-capa" onClick={onCerrar}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <button type="button" className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        <h2>{f.id ? `Producto #${f.id}` : 'Nuevo producto'}</h2>
        {error && <div className="aviso aviso--error">{error}</div>}
        <div className="formulario-admin">
          <label className="campo campo--ancho"><span>Nombre del producto *</span><input value={f.nombre} onChange={c('nombre')} maxLength={120} /></label>
          <label className="campo"><span>Categoría *</span>
            <select value={f.categoria_id} onChange={c('categoria_id')}>
              <option value="">Selecciona…</option>
              {categorias.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.nombre}</option>)}
            </select>
          </label>
          <label className="campo"><span>Precio (S/) *</span><input type="number" step="0.01" min="0" value={f.precio} onChange={c('precio')} /></label>
          <label className="campo campo--ancho"><span>Descripción (visible en la web)</span><textarea rows={2} value={f.descripcion || ''} onChange={c('descripcion')} maxLength={400} /></label>
          <label className="campo campo--ancho"><span>Preparación (interno)</span><textarea rows={4} value={f.preparacion || ''} onChange={c('preparacion')} /></label>
          <label className="campo"><span>Alérgenos (interno)</span><input value={f.alergenos || ''} onChange={c('alergenos')} /></label>
          <label className="campo"><span>Tiempo de preparación (min, interno)</span><input type="number" min="0" value={f.tiempo_preparacion_min ?? ''} onChange={c('tiempo_preparacion_min')} /></label>
          <label className="campo"><span>Orden</span><input type="number" value={f.orden} onChange={c('orden')} /></label>
          <div className="campo"><span>Opciones</span>
            <label className="interruptor"><input type="checkbox" checked={f.disponible} onChange={c('disponible')} /> Disponible (desmarcar = agotado)</label>
            <label className="interruptor"><input type="checkbox" checked={f.destacado} onChange={c('destacado')} /> Destacado / recomendado</label>
            <label className="interruptor"><input type="checkbox" checked={f.activo} onChange={c('activo')} /> Visible en la web</label>
          </div>
          <CampoImagen db={db} valor={f.imagen_url} carpeta="productos" onCambio={(url) => setF((x) => ({ ...x, imagen_url: url }))} />
        </div>
        <div className="acciones">
          <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" className="boton boton--borde" onClick={onCerrar}>Cancelar</button>
          {f.id && <button type="button" className="boton boton--peligro" style={{ marginLeft: 'auto' }} onClick={eliminar}>Eliminar</button>}
        </div>
      </form>
    </div>
  );
}

function FormCategoria({ db, inicial, onCerrar, onGuardado }) {
  const [f, setF] = useState(inicial);
  const [error, setError] = useState('');
  const c = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    if (!f.nombre.trim()) return setError('El nombre es obligatorio.');
    const datos = { nombre: f.nombre.trim(), descripcion: f.descripcion?.trim() || null, imagen_url: f.imagen_url || null, orden: Number(f.orden) || 0, activo: !!f.activo };
    const { error: err } = f.id ? await db.from('categorias').update(datos).eq('id', f.id) : await db.from('categorias').insert(datos);
    if (err) return setError(err.code === '23505' ? 'Ya existe una categoría con ese nombre.' : err.message);
    onGuardado(f.id ? 'Categoría actualizada.' : 'Categoría creada.');
  }
  async function eliminar() {
    if (!window.confirm(`¿Eliminar la categoría "${f.nombre}"?`)) return;
    const { error: err } = await db.from('categorias').delete().eq('id', f.id);
    if (err) return setError(err.code === '23503' ? 'La categoría tiene productos. Muévelos u ocúltala.' : err.message);
    onGuardado('Categoría eliminada.');
  }

  return (
    <div className="modal-capa" onClick={onCerrar}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <button type="button" className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        <h2>{f.id ? `Categoría #${f.id}` : 'Nueva categoría'}</h2>
        {error && <div className="aviso aviso--error">{error}</div>}
        <div className="formulario-admin">
          <label className="campo"><span>Nombre *</span><input value={f.nombre} onChange={c('nombre')} maxLength={60} /></label>
          <label className="campo"><span>Orden</span><input type="number" value={f.orden} onChange={c('orden')} /></label>
          <label className="campo campo--ancho"><span>Descripción</span><input value={f.descripcion || ''} onChange={c('descripcion')} maxLength={150} /></label>
          <label className="interruptor"><input type="checkbox" checked={f.activo} onChange={c('activo')} /> Visible en la web</label>
          <CampoImagen db={db} valor={f.imagen_url} carpeta="categorias" onCambio={(url) => setF((x) => ({ ...x, imagen_url: url }))} />
        </div>
        <div className="acciones">
          <button className="boton">Guardar</button>
          <button type="button" className="boton boton--borde" onClick={onCerrar}>Cancelar</button>
          {f.id && <button type="button" className="boton boton--peligro" style={{ marginLeft: 'auto' }} onClick={eliminar}>Eliminar</button>}
        </div>
      </form>
    </div>
  );
}
