import Link from 'next/link';

export default function Pie({ textos = {}, negocio = {} }) {
  const redes = [
    ['Facebook', textos.facebook_url],
    ['Instagram', textos.instagram_url],
    ['TikTok', textos.tiktok_url],
  ].filter(([, url]) => url);
  return (
    <footer className="pie">
      <div className="contenedor pie__grid">
        <div>
          <h3>{textos.nombre_marca || 'SAZÓN EXPRESS'}</h3>
          <p>{textos.eslogan}</p>
          <p className="pie__legal">{negocio.razon_social} · RUC {negocio.ruc}</p>
        </div>
        <div>
          <h4>Visítanos</h4>
          <p>{negocio.direccion}</p>
          {textos.horario && <p>{textos.horario}</p>}
        </div>
        <div>
          <h4>Contacto</h4>
          {negocio.telefono && <p>Tel.: {negocio.telefono}</p>}
          {negocio.whatsapp && (
            <p><a href={`https://wa.me/${String(negocio.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp: {negocio.whatsapp}</a></p>
          )}
          {negocio.email_contacto && <p><a href={`mailto:${negocio.email_contacto}`}>{negocio.email_contacto}</a></p>}
          {redes.length > 0 && (
            <p className="pie__redes">{redes.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p>
          )}
        </div>
        <div>
          <Link href="/libro-de-reclamaciones" className="libro-enlace">
            <span className="libro-enlace__icono" aria-hidden>📕</span>
            <span><b>Libro de Reclamaciones</b><br /><small>Registra tu reclamo o queja</small></span>
          </Link>
          <p><Link href="/politica-de-privacidad">Política de privacidad</Link></p>
        </div>
      </div>
      <div className="pie__base">{textos.footer_texto}</div>
    </footer>
  );
}
