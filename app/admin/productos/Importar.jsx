'use client';
import { useState } from 'react';
import { soles } from '@/lib/formato';

const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Identifica a qué campo corresponde cada encabezado. */
function campoDe(encabezado) {
  const h = norm(encabezado);
  if (!h) return null;
  if (['id', 'idproducto', 'id producto', 'codigo'].includes(h)) return 'id';
  if (['id categoria', 'idcategoria'].includes(h)) return 'categoria_id';
  if (h.startsWith('categoria')) return 'categoria';
  if (h === 'nombre' || h.startsWith('nombre de') || h === 'producto' || h === 'plato') return 'nombre';
  if (h.startsWith('descripcion')) return 'descripcion';
  if (h.startsWith('precio')) return 'precio';
  if (h.startsWith('preparacion')) return 'preparacion';
  if (h.startsWith('alergeno')) return 'alergenos';
  if (h.startsWith('tiempo')) return 'tiempo_preparacion_min';
  if (h.startsWith('disponible')) return 'disponible';
  return null;
}

export default function Importar({ db, categorias, productos, onTerminado }) {
  const [filas, setFilas] = useState([]);
  const [archivo, setArchivo] = useState('');
  const [msg, setMsg] = useState(null);
  const [procesando, setProcesando] = useState(false);

  async function leer(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setMsg(null); setFilas([]); setArchivo(f.name);
    try {
      const XLSX = await import('xlsx');
      const libro = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      const hoja = libro.Sheets[libro.SheetNames[0]];
      const matriz = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '', raw: true });
      // Buscar la fila de encabezados (la que contiene "nombre" y "precio")
      const idx = matriz.findIndex((r) => { const c = r.map(campoDe); return c.includes('nombre') && c.includes('precio'); });
      if (idx < 0) throw new Error('No se encontró una fila de encabezados con las columnas "Nombre" y "Precio".');
      const mapa = matriz[idx].map(campoDe);
      const catPorNombre = Object.fromEntries(categorias.map((c) => [norm(c.nombre), c]));
      const catPorId = Object.fromEntries(categorias.map((c) => [String(c.id), c]));
      const prodPorNombre = Object.fromEntries(productos.map((p) => [norm(p.nombre), p]));
      const prodPorId = Object.fromEntries(productos.map((p) => [String(p.id), p]));

      const resultado = matriz.slice(idx + 1).map((r, i) => {
        const o = {};
        mapa.forEach((campo, j) => { if (campo) o[campo] = typeof r[j] === 'string' ? r[j].trim() : r[j]; });
        if (!o.nombre && !o.precio) return null;
        const errores = [];
        const precio = Number(String(o.precio ?? '').replace(',', '.').replace(/[^0-9.]/g, ''));
        if (!o.nombre) errores.push('sin nombre');
        if (!(precio > 0)) errores.push('precio no válido');
        let categoria = null;
        if (o.categoria_id && catPorId[String(o.categoria_id)]) categoria = catPorId[String(o.categoria_id)];
        else if (o.categoria) categoria = catPorNombre[norm(o.categoria)] || { id: null, nombre: String(o.categoria).trim(), nueva: true };
        if (!categoria) errores.push('sin categoría');
        const existente = (o.id && prodPorId[String(o.id)]) || prodPorNombre[norm(o.nombre)];
        const tiempo = o.tiempo_preparacion_min === '' || o.tiempo_preparacion_min == null ? null : parseInt(o.tiempo_preparacion_min, 10);
        return {
          fila: idx + i + 2, errores, existente, categoria,
          datos: {
            nombre: String(o.nombre || '').trim(), descripcion: o.descripcion || null, precio,
            preparacion: o.preparacion || null, alergenos: o.alergenos || null,
            tiempo_preparacion_min: Number.isFinite(tiempo) ? tiempo : null,
            ...(o.disponible !== undefined && o.disponible !== '' ? { disponible: !['no', 'false', '0', 'agotado'].includes(norm(o.disponible)) } : {}),
          },
        };
      }).filter(Boolean);
      setFilas(resultado);
      if (!resultado.length) setMsg({ tipo: 'error', texto: 'El archivo no tiene filas de productos.' });
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
    e.target.value = '';
  }

  async function importar() {
    setProcesando(true); setMsg(null);
    try {
      const validas = filas.filter((f) => !f.errores.length);
      // 1) Crear categorías nuevas
      const nuevas = [...new Set(validas.filter((f) => f.categoria.nueva).map((f) => f.categoria.nombre))];
      const idPorNombre = Object.fromEntries(categorias.map((c) => [norm(c.nombre), c.id]));
      for (const [i, nombre] of nuevas.entries()) {
        const { data, error } = await db.from('categorias').insert({ nombre, orden: categorias.length + i + 1 }).select('id').single();
        if (error) throw new Error(`Categoría "${nombre}": ${error.message}`);
        idPorNombre[norm(nombre)] = data.id;
      }
      // 2) Crear o actualizar productos
      let creados = 0; let actualizados = 0; const fallos = [];
      const nuevosProductos = [];
      for (const f of validas) {
        const datos = { ...f.datos, categoria_id: f.categoria.id || idPorNombre[norm(f.categoria.nombre)] };
        if (f.existente) {
          const { error } = await db.from('productos').update(datos).eq('id', f.existente.id);
          if (error) fallos.push(`Fila ${f.fila}: ${error.message}`); else actualizados++;
        } else {
          nuevosProductos.push({ ...datos, orden: f.fila });
        }
      }
      if (nuevosProductos.length) {
        const { error, data } = await db.from('productos').insert(nuevosProductos).select('id');
        if (error) fallos.push(error.code === '23505' ? 'Hay nombres de producto repetidos en el archivo.' : error.message); else creados = data.length;
      }
      setMsg({ tipo: fallos.length ? 'error' : 'ok', texto: `Importación terminada: ${creados} creados, ${actualizados} actualizados${nuevas.length ? `, ${nuevas.length} categorías nuevas` : ''}.${fallos.length ? ' Errores: ' + fallos.join(' · ') : ''}` });
      setFilas([]);
      onTerminado();
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
    setProcesando(false);
  }

  async function plantilla() {
    const XLSX = await import('xlsx');
    const datos = [
      ['ID producto', 'Categoría', 'Nombre', 'Descripción', 'Precio', 'Preparación paso a paso', 'Alérgenos', 'Tiempo (min)'],
      ['', 'Fondo', 'Lomo saltado', 'Lomo, cebolla y tomate salteados con arroz y papas fritas.', 45, '1. Freír las papas…', 'Soya', 25],
    ];
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(datos), 'Productos');
    XLSX.writeFile(libro, 'plantilla_productos_sazon.xlsx');
  }

  const validas = filas.filter((f) => !f.errores.length);
  return (
    <div className="panel-admin">
      <h3>Importar productos desde Excel o CSV</h3>
      <p className="suave">Columnas reconocidas: <b>ID producto</b> (opcional, para actualizar), <b>Categoría</b> o <b>ID categoría</b>, <b>Nombre</b>, <b>Descripción</b>, <b>Precio</b>, <b>Preparación</b>, <b>Alérgenos</b>, <b>Tiempo (min)</b>. Si el nombre ya existe, el producto se actualiza; si la categoría no existe, se crea.</p>
      <div className="acciones">
        <label className="boton">Elegir archivo<input type="file" accept=".xlsx,.xls,.csv" onChange={leer} hidden /></label>
        <button className="boton boton--borde" onClick={plantilla}>Descargar plantilla</button>
        {archivo && <span className="suave">{archivo}</span>}
      </div>
      {msg && <div className={`aviso aviso--${msg.tipo}`} style={{ marginTop: 12 }}>{msg.texto}</div>}
      {filas.length > 0 && (
        <>
          <p style={{ marginTop: 16 }}><b>{filas.length}</b> filas leídas · {validas.filter((f) => !f.existente).length} nuevas · {validas.filter((f) => f.existente).length} a actualizar · {filas.length - validas.length} con errores</p>
          <div className="tabla-envoltura" style={{ maxHeight: 420, overflowY: 'auto' }}>
            <table className="tabla">
              <thead><tr><th>Fila</th><th>Acción</th><th>Nombre</th><th>Categoría</th><th className="num">Precio</th><th>Alérgenos</th><th className="num">Tiempo</th></tr></thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.fila}>
                    <td className="suave">{f.fila}</td>
                    <td>{f.errores.length ? <span className="estado cancelado">{f.errores.join(', ')}</span> : f.existente ? <span className="estado en_proceso">Actualizar #{f.existente.id}</span> : <span className="estado atendido">Nuevo</span>}</td>
                    <td>{f.datos.nombre}</td>
                    <td>{f.categoria?.nombre}{f.categoria?.nueva ? ' (nueva)' : ''}</td>
                    <td className="num">{f.datos.precio > 0 ? soles(f.datos.precio) : '—'}</td>
                    <td className="suave">{f.datos.alergenos}</td>
                    <td className="num">{f.datos.tiempo_preparacion_min ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="acciones">
            <button className="boton" disabled={!validas.length || procesando} onClick={importar}>{procesando ? 'Importando…' : `Importar ${validas.length} productos`}</button>
            <button className="boton boton--borde" onClick={() => setFilas([])}>Descartar</button>
          </div>
        </>
      )}
    </div>
  );
}
