'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Encabezado from './Encabezado';
import Carrusel from './Carrusel';
import Pie from './Pie';
import Carrito from './Carrito';
import Asistente from './Asistente';
import BotonWhatsapp from './BotonWhatsapp';
import VideoPreparacion from './VideoPreparacion';
import { soles, EMOJI_CATEGORIA, slug } from '@/lib/formato';

const CLAVE_CARRITO = 'sazon-carrito-v1';
const RECOMENDADOS_POR_CATEGORIA = 4;

/**
 * modo "inicio": banners, nosotros, categorías y 4 recomendados por categoría.
 * modo "carta": todos los platos con búsqueda y filtro por categoría.
 */
export default function Tienda({ modo = 'inicio', categoriaInicial = '', textos, banners = [], categorias, productos, negocio }) {
  const [carrito, setCarrito] = useState({}); // { producto_id: cantidad }
  const [abierto, setAbierto] = useState(false);
  const [filtro, setFiltro] = useState(() => {
    const c = categorias.find((x) => slug(x.nombre) === slug(categoriaInicial));
    return c ? String(c.id) : 'todas';
  });
  const [busqueda, setBusqueda] = useState('');
  const [aviso, setAviso] = useState('');

  const porId = useMemo(() => Object.fromEntries(productos.map((p) => [p.id, p])), [productos]);

  // Cargar/guardar carrito (se comparte entre la portada y la carta)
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

  function elegirFiltro(valor) {
    setFiltro(valor);
    const c = categorias.find((x) => String(x.id) === valor);
    window.history.replaceState(null, '', c ? `/carta?categoria=${slug(c.nombre)}` : '/carta');
  }

  const tarjeta = (p, categoria) => (
    <Plato key={p.id} p={p} categoria={categoria} cantidad={carrito[p.id]} onAgregar={agregar} onCambiar={cambiar} />
  );

  // ----- Grupos de platos según el modo -----
  let grupos;
  if (modo === 'inicio') {
    grupos = categorias.map((c) => {
      const deCategoria = productos.filter((p) => p.categoria_id === c.id);
      const recomendados = deCategoria.filter((p) => p.destacado);
      return { ...c, platos: (recomendados.length ? recomendados : deCategoria).slice(0, RECOMENDADOS_POR_CATEGORIA) };
    }).filter((c) => c.platos.length > 0);
  } else {
    const texto = busqueda.trim().toLowerCase();
    grupos = categorias
      .filter((c) => filtro === 'todas' || String(c.id) === String(filtro))
      .map((c) => ({
        ...c,
        platos: productos.filter((p) => p.categoria_id === c.id &&
          (!texto || p.nombre.toLowerCase().includes(texto) || (p.descripcion || '').toLowerCase().includes(texto))),
      }))
      .filter((c) => c.platos.length > 0);
  }

  return (
    <>
      <Encabezado textos={textos} cantidad={cantidadTotal} onAbrirCarrito={() => setAbierto(true)} />
      <main>
        {modo === 'inicio' ? (
          <>
            <Carrusel banners={banners} />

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

            {textos.preparacion_video && (
              <section id="preparacion" className="seccion seccion--oscura">
                <div className="contenedor preparacion">
                  <div>
                    <h2 className="titulo-seccion">{textos.preparacion_titulo}</h2>
                    <p className="preparacion__texto">{textos.preparacion_texto}</p>
                  </div>
                  <VideoPreparacion src={textos.preparacion_video} poster={textos.preparacion_portada} titulo={textos.preparacion_titulo} />
                </div>
              </section>
            )}

            <section id="categorias"className="seccion seccion--clara">
              <div className="contenedor">
                <h2 className="titulo-seccion">{textos.categorias_titulo || 'Nuestra carta'}</h2>
                {textos.categorias_subtitulo && <p className="subtitulo-seccion">{textos.categorias_subtitulo}</p>}
                <div className="categorias">
                  {categorias.map((c) => (
                    <Link key={c.id} href={`/carta?categoria=${slug(c.nombre)}`} className="categoria">
                      <span className="categoria__img" style={c.imagen_url ? { backgroundImage: `url(${c.imagen_url})` } : undefined}>
                        {!c.imagen_url && <span aria-hidden>{EMOJI_CATEGORIA(c.nombre)}</span>}
                      </span>
                      <span className="categoria__nombre">{c.nombre}</span>
                      {c.descripcion && <span className="categoria__desc">{c.descripcion}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            <section id="recomendados" className="seccion">
              <div className="contenedor">
                <h2 className="titulo-seccion">{textos.destacados_titulo || 'Nuestros recomendados'}</h2>
                {textos.destacados_subtitulo && <p className="subtitulo-seccion">{textos.destacados_subtitulo}</p>}
                {grupos.map((c) => (
                  <div key={c.id} className="grupo">
                    <div className="grupo__cabecera">
                      <h3 className="grupo__titulo">{EMOJI_CATEGORIA(c.nombre)} {c.nombre}</h3>
                      <Link href={`/carta?categoria=${slug(c.nombre)}`} className="grupo__enlace">Ver todo {c.nombre.toLowerCase()} →</Link>
                    </div>
                    <div className="platos">{c.platos.map((p) => tarjeta(p, c))}</div>
                  </div>
                ))}
                <div className="centrado">
                  <Link href="/carta" className="boton">{textos.carta_boton || 'Ver la carta completa'}</Link>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section id="platos" className="seccion seccion--clara">
            <div className="contenedor">
              <div className="platos__cabecera">
                <div>
                  <h1 className="titulo-seccion">{textos.platos_titulo || 'Carta completa'}</h1>
                  {textos.platos_subtitulo && <p className="subtitulo-seccion">{textos.platos_subtitulo}</p>}
                </div>
                <input className="buscador" type="search" placeholder="Buscar un plato…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar plato" />
              </div>
              <div className="chips">
                <button className={filtro === 'todas' ? 'chip activa' : 'chip'} onClick={() => elegirFiltro('todas')}>Todas</button>
                {categorias.map((c) => (
                  <button key={c.id} className={String(filtro) === String(c.id) ? 'chip activa' : 'chip'} onClick={() => elegirFiltro(String(c.id))}>
                    {EMOJI_CATEGORIA(c.nombre)} {c.nombre}
                  </button>
                ))}
              </div>
              {grupos.length === 0 && <p className="vacio">No encontramos platos con esa búsqueda.</p>}
              {grupos.map((c) => (
                <div key={c.id} className="grupo">
                  <h2 className="grupo__titulo">{EMOJI_CATEGORIA(c.nombre)} {c.nombre} <small className="suave">({c.platos.length})</small></h2>
                  <div className="platos">{c.platos.map((p) => tarjeta(p, c))}</div>
                </div>
              ))}
            </div>
          </section>
        )}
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
      <BotonWhatsapp numero={negocio.whatsapp} />
      <Asistente textos={textos} activo={negocio.asistente_activo} />
    </>
  );
}

function Plato({ p, categoria, cantidad, onAgregar, onCambiar }) {
  return (
    <article className={`plato ${!p.disponible ? 'agotado' : ''}`}>
      <div className="plato__img" style={p.imagen_url ? { backgroundImage: `url(${p.imagen_url})` } : undefined}>
        {!p.imagen_url && <span aria-hidden>{EMOJI_CATEGORIA(categoria.nombre)}</span>}
        {p.destacado && <span className="etiqueta">Recomendado</span>}
        {!p.disponible && <span className="etiqueta etiqueta--gris">Agotado</span>}
      </div>
      <div className="plato__cuerpo">
        <h4>{p.nombre}</h4>
        <p>{p.descripcion}</p>
        <div className="plato__pie">
          <span className="precio">{soles(p.precio)}</span>
          {cantidad ? (
            <div className="contador">
              <button onClick={() => onCambiar(p.id, -1)} aria-label="Quitar uno">−</button>
              <span>{cantidad}</span>
              <button onClick={() => onCambiar(p.id, 1)} aria-label="Agregar uno" disabled={!p.disponible}>+</button>
            </div>
          ) : (
            <button className="boton boton--chico" disabled={!p.disponible} onClick={() => onAgregar(p)}>
              {p.disponible ? 'Agregar' : 'Agotado'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
