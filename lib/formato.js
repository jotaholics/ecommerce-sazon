export const ZONA = 'America/Lima';

export function soles(n) {
  const v = Number(n || 0);
  return 'S/ ' + v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-PE', {
    timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function fecha(iso) {
  if (!iso) return '—';
  // Fechas "YYYY-MM-DD" se muestran sin conversión de zona
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }
  return new Date(iso).toLocaleDateString('es-PE', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric' });
}

export const ETIQUETA_ENTREGA = { delivery: 'Delivery', recojo: 'Recojo en local' };
export const ETIQUETA_PAGO = { efectivo: 'Efectivo', yape: 'Yape', plin: 'Plin', tarjeta: 'Tarjeta (POS)' };
export const ETIQUETA_ESTADO = { pendiente: 'Pendiente', atendido: 'Atendido', cancelado: 'Cancelado' };
export const ETIQUETA_ESTADO_RECLAMO = { pendiente: 'Pendiente', en_proceso: 'En proceso', respondido: 'Respondido' };

export const EMOJI_CATEGORIA = (nombre = '') => {
  const n = nombre.toLowerCase();
  if (n.includes('fondo')) return '🍛';
  if (n.includes('entrada')) return '🥗';
  if (n.includes('postre')) return '🍮';
  if (n.includes('bebida')) return '🥤';
  return '🍽️';
};

export function slug(t = '') {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function escaparHtml(t) {
  return String(t ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
