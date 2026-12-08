'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin, llamarApi, descargarCsv } from '../_lib';
import { soles, fecha, fechaHora, ETIQUETA_ESTADO_RECLAMO } from '@/lib/formato';

const SEMAFORO = {
  vencido: 'Vencido', rojo: 'Vence muy pronto', amarillo: 'Por vencer', verde: 'En plazo', respondido: 'Respondido',
};

function textoPlazo(r) {
  if (r.estado === 'respondido') return 'Respondido';
  const d = r.dias_habiles_restantes;
  if (d < 0) return `Vencido hace ${Math.abs(d)} día(s) hábil(es)`;
  if (d === 0) return 'Vence hoy';
  return `${d} día(s) hábil(es)`;
}

export default function Reclamos() {
  const { db, sesion, refrescarContadores } = useAdmin();
  const [filtro, setFiltro] = useState({ estado: 'abiertos', texto: '' });
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [sel, setSel] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    let q = db.from('v_reclamos').select('*');
    if (filtro.estado === 'abiertos') q = q.neq('estado', 'respondido');
    else if (filtro.estado !== 'todos') q = q.eq('estado', filtro.estado);
    const t = filtro.texto.trim().replace(/[%,()]/g, '');
    if (t) q = q.or(`numero.ilike.%${t}%,nombre_completo.ilike.%${t}%,email.ilike.%${t}%,numero_documento.ilike.%${t}%`);
    q = filtro.estado === 'respondido' || filtro.estado === 'todos' ? q.order('created_at', { ascending: false }) : q.order('fecha_vencimiento', { ascending: true });
    const { data } = await q.limit(500);
    setFilas(data || []); setCargando(false);
  }, [db, filtro]);
  useEffect(() => { cargar(); }, [cargar]);

  const resumen = filas.reduce((a, r) => { a[r.semaforo] = (a[r.semaforo] || 0) + 1; return a; }, {});

  return (
    <>
      <div className="admin__titulo">
        <h1>Libro de reclamaciones</h1>
        <button className="boton boton--borde boton--chico" onClick={() => descargarCsv('reclamos.csv', filas.map((r) => ({
          numero: r.numero, fecha: fechaHora(r.created_at), tipo: r.tipo, consumidor: r.nombre_completo, documento: `${r.tipo_documento} ${r.numero_documento}`,
          email: r.email, telefono: r.telefono, monto: r.monto_reclamado, estado: r.estado, vence: fecha(r.fecha_vencimiento), respondido: fechaHora(r.fecha_respuesta),
        })))}>Exportar CSV</button>
      </div>

      <div className="kpis">
        <div className="kpi"><div className="kpi__etiqueta">Vencidos</div><div className="kpi__valor" style={{ color: 'var(--rojo)' }}>{resumen.vencido || 0}</div></div>
        <div className="kpi"><div className="kpi__etiqueta">Vencen muy pronto</div><div className="kpi__valor" style={{ color: 'var(--rojo)' }}>{resumen.rojo || 0}</div></div>
        <div className="kpi"><div className="kpi__etiqueta">Por vencer</div><div className="kpi__valor" style={{ color: 'var(--ambar)' }}>{resumen.amarillo || 0}</div></div>
        <div className="kpi"><div className="kpi__etiqueta">En plazo</div><div className="kpi__valor" style={{ color: 'var(--verde)' }}>{resumen.verde || 0}</div></div>
      </div>

      <div className="pestanas">
        {[['abiertos', 'Abiertos'], ['pendiente', 'Pendientes'], ['en_proceso', 'En proceso'], ['respondido', 'Respondidos'], ['todos', 'Todos']].map(([v, t]) => (
          <button key={v} className={filtro.estado === v ? 'activa' : ''} onClick={() => setFiltro({ ...filtro, estado: v })}>{t}</button>
        ))}
      </div>
      <div className="barra-filtros">
        <input className="entrada" style={{ minWidth: 300 }} placeholder="Buscar N.°, consumidor, correo o documento" value={filtro.texto} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} />
        <span className="suave">Plazo legal: 15 días hábiles (sin sábados, domingos ni feriados).</span>
      </div>

      <div className="tabla-envoltura">
        <table className="tabla">
          <thead><tr><th>N.°</th><th>Registro</th><th>Tipo</th><th>Consumidor</th><th className="num">Monto</th><th>Estado</th><th>Vence</th><th>Plazo</th></tr></thead>
          <tbody>
            {cargando && !filas.length && <tr><td colSpan={8} className="suave">Cargando…</td></tr>}
            {!cargando && !filas.length && <tr><td colSpan={8} className="suave">No hay registros.</td></tr>}
            {filas.map((r) => (
              <tr key={r.id} className="clic" onClick={() => setSel(r.id)}>
                <td><b>{r.numero}</b></td>
                <td>{fechaHora(r.created_at)}</td>
                <td>{r.tipo === 'reclamo' ? 'Reclamo' : 'Queja'}</td>
                <td>{r.nombre_completo}<br /><span className="suave">{r.email}</span></td>
                <td className="num">{r.monto_reclamado != null ? soles(r.monto_reclamado) : '—'}</td>
                <td><span className={`estado ${r.estado}`}>{ETIQUETA_ESTADO_RECLAMO[r.estado]}</span></td>
                <td>{fecha(r.fecha_vencimiento)}</td>
                <td><span className={`estado ${r.semaforo}`} title={SEMAFORO[r.semaforo]}>{textoPlazo(r)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sel && <DetalleReclamo id={sel} db={db} sesion={sesion} onCerrar={() => setSel(null)} onCambio={() => { cargar(); refrescarContadores(); }} />}
    </>
  );
}

function DetalleReclamo({ id, db, sesion, onCerrar, onCambio }) {
  const [r, setR] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await db.from('v_reclamos').select('*').eq('id', id).single();
    setR(data); setRespuesta(data?.respuesta || '');
  }, [db, id]);
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(estado) {
    setOcupado(true); setMsg(null);
    const cambios = { estado };
    if (estado === 'respondido') {
      if (respuesta.trim().length < 10) { setOcupado(false); return setMsg({ tipo: 'error', texto: 'Escribe la respuesta al consumidor (mín. 10 caracteres).' }); }
      cambios.respuesta = respuesta.trim();
    } else if (respuesta.trim()) {
      cambios.respuesta = respuesta.trim();
    }
    const { error } = await db.from('reclamos').update(cambios).eq('id', id);
    if (error) { setOcupado(false); return setMsg({ tipo: 'error', texto: error.message }); }
    let texto = 'Cambios guardados.';
    if (estado === 'respondido') {
      try {
        const res = await llamarApi(sesion, '/api/admin/responder-reclamo', { reclamo_id: id });
        texto = res.ok ? 'Respuesta registrada y enviada al consumidor por correo.' : `Respuesta registrada, pero no se pudo enviar el correo (${res.error}).`;
      } catch (err) { texto = `Respuesta registrada, pero no se pudo enviar el correo (${err.message}).`; }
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
        {!r ? <p>Cargando…</p> : (
          <>
            <h2>{r.tipo === 'reclamo' ? 'Reclamo' : 'Queja'} {r.numero} <span className={`estado ${r.estado}`}>{ETIQUETA_ESTADO_RECLAMO[r.estado]}</span></h2>
            <p><span className={`estado ${r.semaforo}`}>{textoPlazo(r)}</span> <span className="suave">· Fecha límite: <b>{fecha(r.fecha_vencimiento)}</b></span></p>
            {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
            <div className="detalle-grid">
              <div><span>Registro</span>{fechaHora(r.created_at)}</div>
              <div><span>Consumidor</span>{r.nombre_completo}</div>
              <div><span>Documento</span>{r.tipo_documento} {r.numero_documento}</div>
              <div><span>Teléfono</span>{r.telefono}</div>
              <div><span>Correo</span><a href={`mailto:${r.email}`}>{r.email}</a></div>
              <div><span>Domicilio</span>{r.domicilio}</div>
              {r.menor_edad && <div className="ancho"><span>Menor de edad – Apoderado</span>{r.apoderado_nombre} {r.apoderado_documento}</div>}
              <div><span>Bien contratado</span>{r.tipo_bien === 'producto' ? 'Producto' : 'Servicio'}</div>
              <div><span>Monto reclamado</span>{r.monto_reclamado != null ? soles(r.monto_reclamado) : '—'}</div>
              <div className="ancho"><span>Descripción</span>{r.descripcion_bien}</div>
              <div><span>Fecha del pedido</span>{fecha(r.fecha_pedido)}</div>
              <div><span>N.° de pedido</span>{r.numero_pedido_referencia || '—'}{r.pedido_numero ? ' ✔ vinculado' : ''}</div>
              <div className="ancho"><span>Detalle</span><div style={{ whiteSpace: 'pre-wrap' }}>{r.detalle}</div></div>
              <div className="ancho"><span>Pedido del consumidor</span><div style={{ whiteSpace: 'pre-wrap' }}>{r.pedido_consumidor}</div></div>
              {r.fecha_respuesta && <div className="ancho"><span>Respondido</span>{fechaHora(r.fecha_respuesta)} por {r.respondido_por}</div>}
            </div>
            <label className="campo">
              <span>Respuesta al consumidor</span>
              <textarea rows={5} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} disabled={r.estado === 'respondido'} maxLength={5000} />
            </label>
            {r.estado !== 'respondido' && (
              <div className="acciones">
                {r.estado === 'pendiente' && <button className="boton boton--borde" disabled={ocupado} onClick={() => guardar('en_proceso')}>Marcar en proceso</button>}
                {r.estado === 'en_proceso' && <button className="boton boton--borde" disabled={ocupado} onClick={() => guardar('en_proceso')}>Guardar borrador</button>}
                <button className="boton" disabled={ocupado} onClick={() => guardar('respondido')}>Responder y enviar al consumidor</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
