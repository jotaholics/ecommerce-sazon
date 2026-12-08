'use client';
import { useEffect, useState } from 'react';

export default function Carrusel({ banners = [] }) {
  const [i, setI] = useState(0);
  const total = banners.length;

  useEffect(() => {
    if (total < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % total), 6000);
    return () => clearInterval(t);
  }, [total]);

  if (!total) return null;
  return (
    <section className="carrusel" aria-roledescription="carrusel">
      {banners.map((b, idx) => (
        <div
          key={b.id}
          className={`carrusel__slide ${idx === i ? 'activo' : ''}`}
          style={b.imagen_url ? { backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.65), rgba(0,0,0,.15)), url(${b.imagen_url})` } : undefined}
          aria-hidden={idx !== i}
        >
          <div className="contenedor carrusel__contenido">
            <h1>{b.titulo}</h1>
            {b.subtitulo && <p>{b.subtitulo}</p>}
            {b.texto_boton && (
              <a className="boton boton--acento" href={b.enlace || '#platos'} tabIndex={idx === i ? 0 : -1}>{b.texto_boton}</a>
            )}
          </div>
        </div>
      ))}
      {total > 1 && (
        <>
          <button className="carrusel__flecha izq" onClick={() => setI((i - 1 + total) % total)} aria-label="Anterior">‹</button>
          <button className="carrusel__flecha der" onClick={() => setI((i + 1) % total)} aria-label="Siguiente">›</button>
          <div className="carrusel__puntos">
            {banners.map((b, idx) => (
              <button key={b.id} className={idx === i ? 'activo' : ''} onClick={() => setI(idx)} aria-label={`Banner ${idx + 1}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
