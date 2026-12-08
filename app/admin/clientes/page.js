'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin, descargarCsv } from '../_lib';
import { soles, fecha, fechaHora, ETIQUETA_ESTADO } from '@/lib/formato';

const ORDENES = {
  ultimo_pedido: 'Último pedido', total_comprado: 'Total comprado', pedidos_atendidos: 'N.° de compras', nombre: 'Nombre',
};

export default function Clientes() {
  const { db } = useAdmin();
  const [filas, setFilas] = useState([]);
  const [f, setF] = useState({ texto: '', tipo: 'todos', orden: 'ultimo_pedido' });
  const [sel, setSel] = useState(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    let q = db.from('v_clientes_resumen').select('*');
    if (f.tipo === 'recurrentes') q = q.eq('recurrente', true);
    if (f.tipo === 'una_compra') q = q.eq('pedidos_atendidos', 1);
    if (f.tipo === 'promociones') q = q.eq('acepta_promociones', true);
    const t = f.texto.trim().replace(/[%,()]/g, '');
    if (t) q = q.or(`nombre.ilike.%${t}%,email.ilike.%${t}%,telefono.ilike.%${t}%`);
    q = q.order(f.orden, { ascending: f.orden === 'nombre', nullsFirst: false });
    const { data } = await q.limit(1000);
    setFilas(data || []); setCargando(false);
  }, [db, f]);
  useEffect(() => { cargar(); }, [cargar]);

  const recurrentes = filas.filter((c) => c.recurrente).length;

  return (
    <>
      <div className="admin__titulo">
        <h1>Clientes</h1>
        <button className="boton boton--borde boton--chico" onClick={() => descargarCsv('clientes.csv', filas.map((c) => ({
          nombre: c.nombre, email: c.email, telefono: c.telefono, pedidos: c.total_pedidos, compras: c.pedidos_atendidos,
          total_comprado: c.total_comprado, ticket_medio: c.ticket_medio, ultimo_pedido: fechaHora(c.ultimo_pedido),
          recurrente: c.recurrente ? 'Sí' : 'No', acepta_promociones: c.acepta_promociones ? 'Sí' : 'No',
        })))}>Exportar CSV</button>
      </div>
      <div className="kpis">
        <div className="kpi"><div className="kpi__etiqueta">Clientes en la lista</div><div className="kpi__valor">{filas.length}</div></div>
        <div className="kpi"><div className="kpi__etiqueta">Recurrentes (2+ compras)</div><div className="kpi__valor">{recurrentes}</div></div>
        <div className="kpi"><div className="kpi__etiqueta">Aceptan promociones</div><div className="kpi__valor">{filas.filter((c) => c.acepta_promociones).length}</div></div>
      </div>
      <div className="barra-filtros">
        <input className="entrada" style={{ minWidth: 260 }} placeholder="Buscar nombre, correo o teléfono" value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} />
        <select className="entrada" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
          <option value="todos">Todos</option><option value="recurrentes">Recurrentes</option>
          <option value="una_compra">Una sola compra</option><option value="promociones">Aceptan promociones</option>
        </select>
        <select className="entrada" value={f.orden} onChange={(e) => setF({ ...f, orden: e.target.value })}>
          {Object.entries(ORDENES).map(([v, t]) => <option key={v} value={v}>Ordenar: {t}</option>)}
        </select>
      </div>
      <div className="tabla-envoltura">
        <table className="tabla">
          <thead><tr><th>Cliente</th><th>Teléfono</th><th className="num">Pedidos</th><th className="num">Compras</th><th className="num">Total comprado</th><th className="num">Ticket medio</th><th>Último pedido</th><th>Tipo</th></tr></thead>
          <tbody>
            {cargando && !filas.length && <tr><td colSpan={8} className="suave">Cargando…</td></tr>}
            {!cargando && !filas.length && <tr><td colSpan={8} className="suave">Sin clientes.</td></tr>}
            {filas.map((c) => (
              <tr key={c.id} className="clic" onClick={() => setSel(c)}>
                <td><b>{c.nombre}</b><br /><span className="suave">{c.email}</span></td>
                <td>{c.telefono}</td>
                <td className="num">{c.total_pedidos}</td>
                <td className="num">{c.pedidos_atendidos}</td>
                <td className="num">{soles(c.total_comprado)}</td>
                <td className="num">{soles(c.ticket_medio)}</td>
                <td>{fecha(c.ultimo_pedido)}</td>
                <td>{c.recurrente ? <span className="estado atendido">Recurrente</span> : c.pedidos_atendidos === 1 ? <span className="estado gris">Nuevo</span> : <span className="estado pendiente">Sin compras</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sel && <DetalleCliente db={db} cliente={sel} onCerrar={() => setSel(null)} />}
    </>
  );
}

function DetalleCliente({ db, cliente, onCerrar }) {
  const [pedidos, setPedidos] = useState(null);
  useEffect(() => {
    db.from('pedidos').select('id, numero, created_at, total, estado, tipo_entrega, pedido_detalle(producto_nombre, cantidad)')
      .eq('cliente_id', cliente.id).order('created_at', { ascending: false }).then(({ data }) => setPedidos(data || []));
  }, [db, cliente.id]);
  const favoritos = {};
  (pedidos || []).filter((p) => p.estado === 'atendido').forEach((p) => p.pedido_detalle.forEach((d) => { favoritos[d.producto_nombre] = (favoritos[d.producto_nombre] || 0) + d.cantidad; }));
  const top = Object.entries(favoritos).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div className="modal-capa" onClick={onCerrar}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        <h2>{cliente.nombre}</h2>
        <div className="detalle-grid">
          <div><span>Correo</span><a href={`mailto:${cliente.email}`}>{cliente.email}</a></div>
          <div><span>Teléfono</span>{cliente.telefono}</div>
          <div><span>Cliente desde</span>{fecha(cliente.primer_pedido || cliente.created_at)}</div>
          <div><span>Acepta promociones</span>{cliente.acepta_promociones ? 'Sí' : 'No'}</div>
          <div><span>Total comprado</span>{soles(cliente.total_comprado)}</div>
          <div><span>Ticket medio</span>{soles(cliente.ticket_medio)}</div>
          {top.length > 0 && <div className="ancho"><span>Platos favoritos</span>{top.map(([n, c]) => `${n} (${c})`).join(' · ')}</div>}
        </div>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>N.°</th><th>Fecha</th><th>Detalle</th><th className="num">Total</th><th>Estado</th></tr></thead>
            <tbody>
              {!pedidos && <tr><td colSpan={5} className="suave">Cargando…</td></tr>}
              {(pedidos || []).map((p) => (
                <tr key={p.id}>
                  <td>{p.numero}</td><td>{fechaHora(p.created_at)}</td>
                  <td className="suave">{p.pedido_detalle.map((d) => `${d.cantidad}× ${d.producto_nombre}`).join(', ')}</td>
                  <td className="num">{soles(p.total)}</td>
                  <td><span className={`estado ${p.estado}`}>{ETIQUETA_ESTADO[p.estado]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
