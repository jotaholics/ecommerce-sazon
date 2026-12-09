'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Encabezado({ textos, cantidad = 0, onAbrirCarrito, mostrarCarrito = true }) {
  const marca = textos.nombre_marca || 'SAZÓN EXPRESS';
  const [menuAbierto, setMenuAbierto] = useState(false);
  const cerrar = () => setMenuAbierto(false);

  // Cerrar con Escape y bloquear el scroll del fondo mientras el menú está abierto
  useEffect(() => {
    if (!menuAbierto) return;
    const alTeclear = (e) => { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', alTeclear);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', alTeclear); document.body.style.overflow = ''; };
  }, [menuAbierto]);

  return (
    <header className="encabezado">
      <div className="contenedor encabezado__fila">
        <button className="hamburguesa" onClick={() => setMenuAbierto((v) => !v)}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menuAbierto} aria-controls="menu-principal">
          <span /><span /><span />
        </button>
        <Link href="/" className="marca" aria-label={marca} onClick={cerrar}>
          {textos.logo_url ? <img src={textos.logo_url} alt={marca} className="marca__logo" /> : <span className="marca__icono">🍲</span>}
          <span className="marca__texto">{marca}</span>
        </Link>
        <nav id="menu-principal" className={menuAbierto ? 'menu abierto' : 'menu'}>
          <Link href="/" onClick={cerrar} className="menu__solo-movil">Inicio</Link>
          <Link href="/carta" onClick={cerrar}>Carta</Link>
          <Link href="/#nosotros" onClick={cerrar}>Nosotros</Link>
          <Link href="/libro-de-reclamaciones" onClick={cerrar}>Libro de reclamaciones</Link>
        </nav>
        {menuAbierto && <div className="menu__fondo" onClick={cerrar} aria-hidden />}
        {mostrarCarrito && (
          <button className="boton-carrito" onClick={() => { cerrar(); onAbrirCarrito?.(); }} aria-label="Abrir carrito">
            <span aria-hidden>🛒</span>
            <span className="boton-carrito__texto">Mi pedido</span>
            {cantidad > 0 && <span className="globo">{cantidad}</span>}
          </button>
        )}
      </div>
    </header>
  );
}
