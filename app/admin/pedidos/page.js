'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin, llamarApi, descargarCsv } from '../_lib';
import { soles, fechaHora, ETIQUETA_ENTREGA, ETIQUETA_PAGO, ETIQUETA_ESTADO } from '@/lib/formato';

const POR_PAGINA = 50;

export default function Pedidos() {
  const { db, sesion, refrescarContadores } = useAdmin();
  const [filtro, setFiltro] = useState({ estado: 'pendiente', texto: '', desde: '', hasta: '' });
  const [pagina, setPagina] = useState(0);
  const [filas, setFilas] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [sel, setSel] = useState(null);

  const consulta = useCallback((q) => {
    if (filtro.estado !== 'todos') q = q.eq('estado', filtro.estado);
    if (filtro.desde) q = q.gte('created_at', `${filtro.desde}T00:00:00-05:00`);
    if (filtro.hasta) q = q.lte('created_at', `${filtro.hasta}T23:59:59-05:00`);
    const t = filtro.texto.trim().replace(/[%,()]/g, '');
    if (t) q = q.or(`numero.ilike.%${t}%,cliente_nombre.ilike.%${t}%,cliente_email.ilike.%${t}%,cliente_telefono.ilike.%${t}%`);
    return q;
  }, [filtro]);

  const cargar = useCallback(async () => {
    setCargando(true);
    const q = consulta(db.from('pedidos').select('*', { count: 'exact' }))
      .order('created_at', { ascending: filtro.estado === 'pendiente' })
      .range(pagina * POR_PAGINA, pagina * POR_PAGINA + POR_PAGINA - 1);
    const { data, count } = await q;
    setFilas(data || []); setTotal(count || 0); setCargando(false);
  }, [db, consulta, pagina, filtro.estado]);

  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { setPagina(0); }, [filtro]);
  // Actualización automática cada 30 s para ver pedidos nuevos
  useEffect(() => { const t = setInterval(cargar, 30000); return () => clearInterval(t); }, [cargar]);

  async function exportar() {
    const { data } = await consulta(db.from('pedidos').select('numero, created_at, cliente_nombre, cliente_email, cliente_telefono, tipo_entrega, direccion_entrega, metodo_pago, subtotal, costo_envio, total, estado'))
      .order('created_at', { ascending: false }).limit(5000);
    descargarCsv('pedidos.csv', (data || []).map((p) => ({ ...p, created_at: fechaHora(p.created_at) })));
  }

  return (
    <>
      <div className="admin__titulo">
        <h1>Pedidos</h1>
        <button className="boton boton--borde boton--chico" onClick={exportar}>Exportar CSV</button>
      </div>
      <div className="pestanas">
        {['pendiente', 'atendido', 'cancelado', 'todos'].map((e) => (
          <button key={e} className={filtro.estado === e ? 'activa' : ''} onClick={() => setFiltro({ ...filtro, estado: e })}>
            {e === 'todos' ? 'Todos' : ETIQUETA_ESTADO[e]}
          </button>
        ))}
      </div>
      <div className="barra-filtros">
        <input className="entrada" placeholder="Buscar N.°, cliente, correo o teléfono" value={filtro.texto} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} style={{ minWidth: 280 }} />
        <label className="suave">Desde <input className="entrada" type="date" value={filtro.desde} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} /></label>
        <label className="suave">Hasta <input className="entrada" type="date" value={filtro.hasta} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} /></label>
        <span className="suave">{total} pedidos</span>
      </div>

      <div className="tabla-envoltura">
        <table className="tabla">
          <thead><tr><th>N.°</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th>Pago</th><th className="num">Total</th><th>Estado</th></tr></thead>
          <tbody>
            {cargando && !filas.length && <tr><td colSpan={7} className="suave">Cargando…</td></tr>}
            {!cargando && !filas.length && <tr><td colSpan={7} className="suave">No hay pedidos con estos filtros.</td></tr>}
            {filas.map((p) => (
              <tr key={p.id} className="clic" onClick={() => setSel(p.id)}>
                <td><b>{p.numero}</b>{p.es_demo && <span className="estado gris" style={{ marginLeft: 6 }}>demo</span>}</td>
                <td>{fechaHora(p.created_at)}</td>
                <td>{p.cliente_nombre}<br /><span className="suave">{p.cliente_telefono}</span></td>
                <td>{ETIQUETA_ENTREGA[p.tipo_entrega]}</td>
                <td>{ETIQUETA_PAGO[p.metodo_pago]}</td>
                <td className="num"><b>{soles(p.total)}</b></td>
                <td><span className={`estado ${p.estado}`}>{ETIQUETA_ESTADO[p.estado]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > POR_PAGINA && (
        <div className="acciones">
          <button className="boton boton--borde boton--chico" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <span className="suave">Página {pagina + 1} de {Math.ceil(total / POR_PAGINA)}</span>
          <button className="boton boton--borde boton--chico" disabled={(pagina + 1) * POR_PAGINA >= total} onClick={() => setPagina(pagina + 1)}>Siguiente</button>
        </div>
      )}

      {sel && <DetallePedido id={sel} onCerrar={() => setSel(null)} onCambio={() => { cargar(); refrescarContadores(); }} db={db} sesion={sesion} />}
    </>
  );
}

function DetallePedido({ id, onCerrar, onCambio, db, sesion }) {
  const [p, setP] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [notificar, setNotificar] = useState(true);
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await db.from('pedidos').select('*, pedido_detalle(*), pedido_historial_estados(*)').eq('id', id).single();
    setP(data);
  }, [db, id]);
  useEffect(() => { cargar(); }, [cargar]);

  async function cambiarEstado(estado) {
    if (estado === 'cancelado' && motivo.trim().length < 3) return setMsg({ tipo: 'error', texto: 'Indica el motivo de la cancelación.' });
    setOcupado(true); setMsg(null);
    const { error } = await db.from('pedidos').update({ estado, motivo_cancelacion: estado === 'cancelado' ? motivo.trim() : null }).eq('id', id);
    if (error) { setOcupado(false); return setMsg({ tipo: 'error', texto: error.message }); }
    let texto = `Pedido marcado como ${ETIQUETA_ESTADO[estado].toLowerCase()}.`;
    if (notificar && estado !== 'pendiente') {
      try {
        const r = await llamarApi(sesion, '/api/admin/notificar-estado', { pedido_id: id });
        texto += r.ok ? ' Se notificó al cliente por correo.' : ` No se pudo enviar el correo (${r.error}).`;
      } catch (err) { texto += ` No se pudo enviar el correo (${err.message}).`; }
    }
    setMsg({ tipo: 'ok', texto });
    setOcupado(false);
    await cargar();
    onCambio();
  }

  return (
    <div className="modal-capa" onClick={onCerrar}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        {!p ? <p>Cargando…</p> : (
          <>
            <h2>Pedido {p.numero} <span className={`estado ${p.estado}`}>{ETIQUETA_ESTADO[p.estado]}</span></h2>
            {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
            <div className="detalle-grid">
              <div><span>Cliente</span>{p.cliente_nombre}</div>
              <div><span>Fecha</span>{fechaHora(p.created_at)}</div>
              <div><span>Correo</span><a href={`mailto:${p.cliente_email}`}>{p.cliente_email}</a></div>
              <div><span>Teléfono</span><a href={`https://wa.me/51${p.cliente_telefono.replace(/\D/g, '').slice(-9)}`} target="_blank" rel="noreferrer">{p.cliente_telefono}</a></div>
              <div><span>Entrega</span>{ETIQUETA_ENTREGA[p.tipo_entrega]}</div>
              <div><span>Pago al recibir</span>{ETIQUETA_PAGO[p.metodo_pago]}</div>
              {p.tipo_entrega === 'delivery' && <div className="ancho"><span>Dirección</span>{p.direccion_entrega}{p.referencia_entrega ? ` — ${p.referencia_entrega}` : ''}</div>}
              {p.comentarios && <div className="ancho"><span>Comentarios</span>{p.comentarios}</div>}
              {p.motivo_cancelacion && <div className="ancho"><span>Motivo de cancelación</span>{p.motivo_cancelacion}</div>}
            </div>
            <div className="tabla-envoltura">
              <table className="tabla">
                <thead><tr><th>Plato</th><th className="num">Cant.</th><th className="num">P. unit.</th><th className="num">Subtotal</th></tr></thead>
                <tbody>
                  {p.pedido_detalle.map((d) => (
                    <tr key={d.id}><td>{d.producto_nombre}</td><td className="num">{d.cantidad}</td><td className="num">{soles(d.precio_unitario)}</td><td className="num">{soles(d.subtotal)}</td></tr>
                  ))}
                  <tr><td colSpan={3} className="num">Subtotal</td><td className="num">{soles(p.subtotal)}</td></tr>
                  <tr><td colSpan={3} className="num">Envío</td><td className="num">{soles(p.costo_envio)}</td></tr>
                  <tr><td colSpan={3} className="num"><b>Total</b></td><td className="num"><b>{soles(p.total)}</b></td></tr>
                </tbody>
              </table>
            </div>

            <div className="acciones" style={{ alignItems: 'center' }}>
              {p.estado !== 'atendido' && <button className="boton boton--verde" disabled={ocupado} onClick={() => cambiarEstado('atendido')}>✔ Marcar atendido</button>}
              {p.estado !== 'pendiente' && <button className="boton boton--borde" disabled={ocupado} onClick={() => cambiarEstado('pendiente')}>Volver a pendiente</button>}
              <label className="interruptor"><input type="checkbox" checked={notificar} onChange={(e) => setNotificar(e.target.checked)} /> Notificar al cliente por correo</label>
            </div>
            {p.estado !== 'cancelado' && (
              <div className="acciones">
                <input className="entrada" style={{ flex: 1 }} placeholder="Motivo de la cancelación" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} />
                <button className="boton boton--peligro" disabled={ocupado} onClick={() => cambiarEstado('cancelado')}>Cancelar pedido</button>
              </div>
            )}

            <h3 style={{ marginTop: 20, fontSize: '1rem' }}>Historial</h3>
            <ul className="suave">
              {[...p.pedido_historial_estados].sort((a, b) => a.id - b.id).map((h) => (
                <li key={h.id}>{fechaHora(h.created_at)} — {h.estado_anterior ? `${ETIQUETA_ESTADO[h.estado_anterior]} → ` : 'Registrado como '}{ETIQUETA_ESTADO[h.estado_nuevo]}{h.usuario_email ? ` (${h.usuario_email})` : ''}{h.nota ? ` · ${h.nota}` : ''}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
