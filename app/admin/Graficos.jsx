'use client';
import { useState } from 'react';

const COLOR = '#C62828';
const COLOR_SUAVE = '#E9A5A5';

/** Barras verticales de una sola serie con tooltip al pasar el mouse. El último mes se resalta. */
export function BarrasMensuales({ datos, valor, formato, etiqueta }) {
  const [hover, setHover] = useState(null);
  const W = 640; const H = 220; const M = { t: 16, r: 8, b: 28, l: 8 };
  const max = Math.max(1, ...datos.map((d) => Number(d[valor]) || 0));
  const ancho = (W - M.l - M.r) / Math.max(1, datos.length);
  const barra = Math.min(36, ancho * 0.6);
  const y = (v) => M.t + (H - M.t - M.b) * (1 - v / max);
  const mes = (s) => {
    const [a, m] = s.split('-');
    return new Date(Number(a), Number(m) - 1, 1).toLocaleDateString('es-PE', { month: 'short' }).replace('.', '');
  };
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={etiqueta}>
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <line key={p} x1={M.l} x2={W - M.r} y1={y(max * p)} y2={y(max * p)} stroke="#EFE9E3" strokeWidth="1" />
        ))}
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="#D9D0C7" strokeWidth="1" />
        {datos.map((d, i) => {
          const v = Number(d[valor]) || 0;
          const x = M.l + i * ancho + (ancho - barra) / 2;
          const alto = Math.max(0, H - M.b - y(v));
          const ultimo = i === datos.length - 1;
          return (
            <g key={d.mes} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={M.l + i * ancho} y={M.t} width={ancho} height={H - M.t - M.b} fill="transparent" />
              {alto > 0 && (
                <path d={`M${x},${H - M.b} v${-(alto - Math.min(4, alto))} q0,-${Math.min(4, alto)} ${Math.min(4, alto)},-${Math.min(4, alto)} h${barra - 2 * Math.min(4, alto)} q${Math.min(4, alto)},0 ${Math.min(4, alto)},${Math.min(4, alto)} v${alto - Math.min(4, alto)} z`}
                  fill={ultimo || hover === i ? COLOR : COLOR_SUAVE} />
              )}
              <text x={x + barra / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#6B625C">{mes(d.mes)}</text>
              {ultimo && v > 0 && <text x={x + barra / 2} y={y(v) - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1F1A17">{formato(v)}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="tooltip-grafico" style={{ left: `${((M.l + hover * ancho + ancho / 2) / W) * 100}%` }}>
          <b>{mes(datos[hover].mes)} {datos[hover].mes.slice(0, 4)}</b><br />{etiqueta}: {formato(Number(datos[hover][valor]) || 0)}
        </div>
      )}
    </div>
  );
}

/** Barras horizontales (ranking) con valor al final. */
export function BarrasHorizontales({ datos, etiqueta, valor, formato, detalle }) {
  const max = Math.max(1, ...datos.map((d) => Number(d[valor]) || 0));
  if (!datos.length) return <p className="suave">Sin datos en este periodo.</p>;
  return (
    <div className="ranking">
      {datos.map((d, i) => (
        <div key={i} className="ranking__fila" title={detalle ? detalle(d) : undefined}>
          <span className="ranking__nombre">{d[etiqueta]}</span>
          <span className="ranking__barra"><span style={{ width: `${(Number(d[valor]) / max) * 100}%` }} /></span>
          <span className="ranking__valor">{formato(Number(d[valor]))}</span>
        </div>
      ))}
    </div>
  );
}
