'use client';
import { useEffect, useMemo, useState } from 'react';
import Encabezado from './Encabezado';
import Carrusel from './Carrusel';
import Pie from './Pie';
import Carrito from './Carrito';
import Asistente from './Asistente';
import { soles, EMOJI_CATEGORIA, slug } from '@/lib/formato';

const CLAVE_CARRITO = 'sazon-carrito-v1';

export default function Tienda({ textos, banners, categorias, productos, negocio }) {
  const [carrito, setCarrito] = useState({}); // { producto_id: cantidad }
  const [abierto, setAbierto] = useState(false);
  const [filtro, setFiltro] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [aviso, setAviso] = useState('');

  const porId = useMemo(() => Object.fromEntries(productos.map((p) => [p.id, p])), [productos]);

  // Cargar/guardar carrito
  useEffect(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '{}');
      const limpio = {};
      Object.entries(guardado).forEach(([id, c]) => { if (porId[id] && porId[id].disponible && c > 0) limpio[id] = Math.min(99, c); });
      setCarrito(limpio);
    } catch { /* ignorar */ }
  }, [porId]);
  useEffect(() => { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); }, [carrito]);

  const items = Object.entries(carrito)
    .filter(([id]) => porId[id])
    .map(([id, cantidad]) => ({ ...porId[id], cantidad }));
  const cantidadTotal = items.reduce((s, i) => s + i.cantidad, 0);
  const subtotal = items.reduce((s, i) => s + i.cantidad * Number(i.precio), 0);

  function cambiar(id, delta) {
    setCarrito((c) => {
      const n = Math.max(0, Math.min(99, (c[id] || 0) + delta));
      const copia = { ...c };
      if (n === 0) delete copia[id]; else copia[id] = n;
      return copia;
    });
  }
  function agregar(p) {
    cambiar(p.id, 1);
    setAviso(`${p.nombre} agregado`);
    setTimeout(() => setAviso(''), 1800);
  }

  const texto = busqueda.trim().toLowerCase();
  const categoriasVisibles = categorias
    .filter((c) => filtro === 'todas' || String(c.id) === String(filtro))
    .map((c) => ({
      ...c,
      platos: productos.filter((p) => p.categoria_id === c.id &&
        (!texto || p.nombre.toLowerCase().includes(texto) || (p.descripcion || '').toLowerCase().includes(texto))),
    }))
    .filter((c) => c.platos.length > 0);

  function elegirCategoria(id) {
    setFiltro(String(id));
    document.getElementById('platos')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <Encabezado textos={textos} cantidad={cantidadTotal} onAbrirCarrito={() => setAbierto(true)} />
      <main>
        <Carrusel banners={banners} />

        <section id="categorias" className="seccion">
          <div className="contenedor">
            <h2 className="titulo-seccion">{textos.categorias_titulo || 'Nuestra carta'}</h2>
            {textos.categorias_subtitulo && <p className="subtitulo-seccion">{textos.categorias_subtitulo}</p>}
            <div className="categorias">
              {categorias.map((c) => (
                <button key={c.id} id={`categoria-${slug(c.nombre)}`} className={`categoria ${String(filtro) === String(c.id) ? 'activa' : ''}`}
                  onClick={() => elegirCategoria(c.id)}>
                  <span className="categoria__img" style={c.imagen_url ? { backgroundImage: `url(${c.imagen_url})` } : undefined}>
                    {!c.imagen_url && <span aria-hidden>{EMOJI_CATEGORIA(c.nombre)}</span>}
                  </span>
                  <span className="categoria__nombre">{c.nombre}</span>
                  {c.descripcion && <span className="categoria__desc">{c.descripcion}</span>}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="platos" className="seccion seccion--clara">
          <div className="contenedor">
            <div className="platos__cabecera">
              <div>
                <h2 className="titulo-seccion">{textos.platos_titulo || 'Platos'}</h2>
                {textos.platos_subtitulo && <p className="subtitulo-seccion">{textos.platos_subtitulo}</p>}
              </div>
              <input className="buscador" type="search" placeholder="Buscar un plato…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar plato" />
            </div>
            <div className="chips">
              <button className={filtro === 'todas' ? 'chip activa' : 'chip'} onClick={() => setFiltro('todas')}>Todas</button>
              {categorias.map((c) => (
                <button key={c.id} className={String(filtro) === String(c.id) ? 'chip activa' : 'chip'} onClick={() => setFiltro(String(c.id))}>{c.nombre}</button>
              ))}
            </div>

            {categoriasVisibles.length === 0 && <p className="vacio">No encontramos platos con esa búsqueda.</p>}

            {categoriasVisibles.map((c) => (
              <div key={c.id} className="grupo">
                <h3 className="grupo__titulo">{EMOJI_CATEGORIA(c.nombre)} {c.nombre}</h3>
                <div className="platos">
                  {c.platos.map((p) => (
                    <article key={p.id} className={`plato ${!p.disponible ? 'agotado' : ''}`}>
                      <div className="plato__img" style={p.imagen_url ? { backgroundImage: `url(${p.imagen_url})` } : undefined}>
                        {!p.imagen_url && <span aria-hidden>{EMOJI_CATEGORIA(c.nombre)}</span>}
                        {p.destacado && <span className="etiqueta">Recomendado</span>}
                        {!p.disponible && <span className="etiqueta etiqueta--gris">Agotado</span>}
                      </div>
                      <div className="plato__cuerpo">
                        <h4>{p.nombre}</h4>
                        <p>{p.descripcion}</p>
                        <div className="plato__pie">
                          <span className="precio">{soles(p.precio)}</span>
                          {carrito[p.id] ? (
                            <div className="contador">
                              <button onClick={() => cambiar(p.id, -1)} aria-label="Quitar uno">−</button>
                              <span>{carrito[p.id]}</span>
                              <button onClick={() => cambiar(p.id, 1)} aria-label="Agregar uno" disabled={!p.disponible}>+</button>
                            </div>
                          ) : (
                            <button className="boton boton--chico" disabled={!p.disponible} onClick={() => agregar(p)}>
                              {p.disponible ? 'Agregar' : 'Agotado'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="nosotros" className="seccion">
          <div className="contenedor nosotros">
            <div className="nosotros__img" style={textos.nosotros_imagen ? { backgroundImage: `url(${textos.nosotros_imagen})` } : undefined}>
              {!textos.nosotros_imagen && <span aria-hidden>👩‍🍳</span>}
            </div>
            <div>
              <h2 className="titulo-seccion">{textos.nosotros_titulo}</h2>
              <p className="nosotros__texto">{textos.nosotros_texto}</p>
              {textos.horario && <p><b>Horario:</b> {textos.horario}</p>}
              <p><b>Dirección:</b> {negocio.direccion}</p>
            </div>
          </div>
        </section>
      </main>
      <Pie textos={textos} negocio={negocio} />

      {cantidadTotal > 0 && !abierto && (
        <button className="barra-carrito" onClick={() => setAbierto(true)}>
          <span>{cantidadTotal} {cantidadTotal === 1 ? 'producto' : 'productos'}</span>
          <b>Ver pedido · {soles(subtotal)}</b>
        </button>
      )}
      {aviso && <div className="toast" role="status">{aviso}</div>}

      <Carrito abierto={abierto} onCerrar={() => setAbierto(false)} items={items} subtotal={subtotal}
        onCambiar={cambiar} onVaciar={() => setCarrito({})} negocio={negocio} textos={textos} />
      <Asistente textos={textos} activo={negocio.asistente_activo} />
    </>
  );
}
