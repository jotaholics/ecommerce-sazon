'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdmin } from './_lib';
import { BarrasMensuales, BarrasHorizontales } from './Graficos';
import { soles } from '@/lib/formato';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const entero = (n) => Number(n || 0).toLocaleString('es-PE');

function hoyLima() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit' }).format(new Date()).split('-');
  return { anio: Number(p[0]), mes: Number(p[1]) };
}

function Kpi({ etiqueta, actual, anterior, formato, nota }) {
  const a = Number(actual || 0); const b = Number(anterior || 0);
  let delta = null;
  if (b > 0) delta = ((a - b) / b) * 100;
  const clase = delta === null || Math.abs(delta) < 0.5 ? 'igual' : delta > 0 ? 'sube' : 'baja';
  return (
    <div className="kpi">
      <div className="kpi__etiqueta">{etiqueta}</div>
      <div className="kpi__valor">{formato(a)}</div>
      {anterior !== undefined ? (
        <div className={`kpi__delta ${clase}`}>
          {delta === null ? 'Sin datos del mes anterior' : `${delta > 0 ? '▲' : delta < 0 ? '▼' : '='} ${Math.abs(delta).toFixed(1)}% vs mes anterior (${formato(b)})`}
        </div>
      ) : <div className="kpi__delta igual">{nota}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { db } = useAdmin();
  const [periodo, setPeriodo] = useState(hoyLima);
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [vistaTop, setVistaTop] = useState('mes');

  useEffect(() => {
    setD(null);
    db.rpc('dashboard', { p_anio: periodo.anio, p_mes: periodo.mes }).then(({ data, error: e }) => {
      if (e) setError(e.message); else setD(data);
    });
  }, [db, periodo]);

  const anios = [];
  for (let a = hoyLima().anio; a >= 2025; a--) anios.push(a);

  return (
    <>
      <div className="admin__titulo">
        <h1>Dashboard</h1>
        <div className="barra-filtros" style={{ margin: 0 }}>
          <select className="entrada" value={periodo.mes} onChange={(e) => setPeriodo({ ...periodo, mes: Number(e.target.value) })} aria-label="Mes">
            {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select className="entrada" value={periodo.anio} onChange={(e) => setPeriodo({ ...periodo, anio: Number(e.target.value) })} aria-label="Año">
            {anios.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="aviso aviso--error">{error}</div>}
      {!d ? <p className="suave">Cargando indicadores…</p> : (
        <>
          <p className="suave" style={{ marginTop: -10 }}>Las ventas consideran solo pedidos <b>atendidos</b>. Periodo: {MESES[periodo.mes - 1]} {periodo.anio}.</p>
          {(d.pendientes_total > 0 || d.reclamos_por_vencer > 0) && (
            <div className="aviso aviso--info">
              {d.pendientes_total > 0 && <><Link href="/admin/pedidos"><b>{d.pendientes_total} pedido(s) pendiente(s)</b></Link> por atender. </>}
              {d.reclamos_por_vencer > 0 && <><Link href="/admin/reclamos"><b>{d.reclamos_por_vencer} reclamo(s)</b></Link> vencidos o por vencer.</>}
            </div>
          )}
          <div className="kpis">
            <Kpi etiqueta="Ventas del mes" actual={d.actual.ventas} anterior={d.anterior.ventas} formato={soles} />
            <Kpi etiqueta="Transacciones" actual={d.actual.transacciones} anterior={d.anterior.transacciones} formato={entero} />
            <Kpi etiqueta="Ticket medio" actual={d.actual.ticket_medio} anterior={d.anterior.ticket_medio} formato={soles} />
          </div>
          <div className="kpis">
            <Kpi etiqueta="Clientes que compraron en el mes" actual={d.actual.clientes} anterior={d.anterior.clientes} formato={entero} />
            <Kpi etiqueta="Clientes nuevos del mes" actual={d.clientes_nuevos_mes} formato={entero} nota="Primera compra en el periodo" />
            <Kpi etiqueta="Clientes recurrentes" actual={d.clientes_recurrentes} formato={entero}
              nota={`${d.clientes_recurrentes_mes} compraron este mes · ${d.clientes_con_compra ? ((d.clientes_recurrentes / d.clientes_con_compra) * 100).toFixed(0) : 0}% de los clientes`} />
            <Kpi etiqueta="Clientes registrados" actual={d.clientes_total} formato={entero} nota={`${entero(d.clientes_con_compra)} con al menos una compra`} />
          </div>

          <div className="paneles">
            <div className="panel-admin">
              <h3>Ventas por mes (últimos 12 meses)</h3>
              <BarrasMensuales datos={d.ventas_por_mes} valor="ventas" formato={soles} etiqueta="Ventas" />
            </div>
            <div className="panel-admin">
              <h3>Platos más vendidos</h3>
              <div className="pestanas" style={{ marginBottom: 12 }}>
                <button className={vistaTop === 'mes' ? 'activa' : ''} onClick={() => setVistaTop('mes')}>Este mes</button>
                <button className={vistaTop === 'historico' ? 'activa' : ''} onClick={() => setVistaTop('historico')}>Histórico</button>
              </div>
              <BarrasHorizontales datos={vistaTop === 'mes' ? d.top_platos_mes : d.top_platos_historico} etiqueta="nombre" valor="unidades"
                formato={(v) => `${entero(v)} u.`} detalle={(x) => `${x.nombre}: ${entero(x.unidades)} unidades · ${soles(x.importe)}`} />
            </div>
          </div>

          <div className="paneles">
            <div className="panel-admin">
              <h3>Transacciones por mes</h3>
              <BarrasMensuales datos={d.ventas_por_mes} valor="transacciones" formato={entero} etiqueta="Transacciones" />
            </div>
            <div className="panel-admin">
              <h3>Ventas por categoría (mes)</h3>
              <BarrasHorizontales datos={d.ventas_por_categoria_mes} etiqueta="categoria" valor="importe" formato={soles} />
              <h3 style={{ marginTop: 20 }}>Pedidos del mes por estado</h3>
              <p>
                <span className="estado atendido">Atendidos: {d.pedidos_por_estado_mes.atendido || 0}</span>{' '}
                <span className="estado pendiente">Pendientes: {d.pedidos_por_estado_mes.pendiente || 0}</span>{' '}
                <span className="estado cancelado">Cancelados: {d.pedidos_por_estado_mes.cancelado || 0}</span>
              </p>
            </div>
          </div>

          <div className="panel-admin">
            <h3>Ticket medio por mes</h3>
            <BarrasMensuales datos={d.ventas_por_mes} valor="ticket_medio" formato={soles} etiqueta="Ticket medio" />
            <details style={{ marginTop: 12 }}>
              <summary className="suave">Ver tabla</summary>
              <table className="tabla">
                <thead><tr><th>Mes</th><th className="num">Ventas</th><th className="num">Transacciones</th><th className="num">Ticket medio</th></tr></thead>
                <tbody>{d.ventas_por_mes.map((m) => (
                  <tr key={m.mes}><td>{m.mes}</td><td className="num">{soles(m.ventas)}</td><td className="num">{entero(m.transacciones)}</td><td className="num">{soles(m.ticket_medio)}</td></tr>
                ))}</tbody>
              </table>
            </details>
          </div>
        </>
      )}
    </>
  );
}
