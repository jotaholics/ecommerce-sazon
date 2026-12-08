'use client';
import Link from 'next/link';

export default function Encabezado({ textos, cantidad = 0, onAbrirCarrito, mostrarCarrito = true }) {
  const marca = textos.nombre_marca || 'SAZÓN EXPRESS';
  return (
    <header className="encabezado">
      <div className="contenedor encabezado__fila">
        <Link href="/" className="marca" aria-label={marca}>
          {textos.logo_url ? <img src={textos.logo_url} alt={marca} className="marca__logo" /> : <span className="marca__icono">🍲</span>}
          <span className="marca__texto">{marca}</span>
        </Link>
        <nav className="menu">
          <Link href="/#categorias">Carta</Link>
          <Link href="/#nosotros">Nosotros</Link>
          <Link href="/libro-de-reclamaciones">Libro de reclamaciones</Link>
        </nav>
        {mostrarCarrito && (
          <button className="boton-carrito" onClick={onAbrirCarrito} aria-label="Abrir carrito">
            <span aria-hidden>🛒</span>
            <span className="boton-carrito__texto">Mi pedido</span>
            {cantidad > 0 && <span className="globo">{cantidad}</span>}
          </button>
        )}
      </div>
    </header>
  );
}
