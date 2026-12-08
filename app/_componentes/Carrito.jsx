'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { soles, ETIQUETA_PAGO } from '@/lib/formato';

const CLAVE_DATOS = 'sazon-cliente-v1';
const VACIO = { nombre: '', email: '', telefono: '', tipo_entrega: '', direccion: '', referencia: '', metodo_pago: 'efectivo', comentarios: '', acepta_politica: false, acepta_promociones: false };

export default function Carrito({ abierto, onCerrar, items, subtotal, onCambiar, onVaciar, negocio, textos }) {
  const [paso, setPaso] = useState('carrito'); // carrito | datos | listo
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [resultado, setResultado] = useState(null);

  const tipoPorDefecto = negocio.acepta_delivery !== false ? 'delivery' : 'recojo';

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE_DATOS) || 'null');
      if (d) setF((x) => ({ ...x, nombre: d.nombre || '', email: d.email || '', telefono: d.telefono || '', direccion: d.direccion || '', referencia: d.referencia || '' }));
    } catch { /* ignorar */ }
  }, []);
  useEffect(() => { if (!f.tipo_entrega) setF((x) => ({ ...x, tipo_entrega: tipoPorDefecto })); }, [tipoPorDefecto, f.tipo_entrega]);
  useEffect(() => { if (!abierto && paso === 'listo') setPaso('carrito'); }, [abierto]); // eslint-disable-line

  const envio = f.tipo_entrega === 'delivery' ? Number(negocio.costo_delivery || 0) : 0;
  const total = subtotal + envio;
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function validar() {
    const er = {};
    if (f.nombre.trim().length < 3) er.nombre = 'Ingresa tu nombre completo.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) er.email = 'Ingresa un correo válido.';
    if (!/^\+?[0-9 ]{7,15}$/.test(f.telefono.trim())) er.telefono = 'Ingresa un teléfono válido (solo números).';
    if (f.tipo_entrega === 'delivery' && f.direccion.trim().length < 5) er.direccion = 'Ingresa la dirección de entrega.';
    if (!f.acepta_politica) er.acepta_politica = 'Debes aceptar la política de privacidad.';
    setErrores(er);
    return Object.keys(er).length === 0;
  }

  async function enviar(e) {
    e.preventDefault();
    setErrorGeneral('');
    if (!validar()) return;
    setEnviando(true);
    try {
      const r = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })) }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'No pudimos registrar tu pedido.');
      localStorage.setItem(CLAVE_DATOS, JSON.stringify({ nombre: f.nombre, email: f.email, telefono: f.telefono, direccion: f.direccion, referencia: f.referencia }));
      setResultado(data);
      setPaso('listo');
      onVaciar();
    } catch (err) {
      setErrorGeneral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (!abierto) return null;
  return (
    <div className="capa" onClick={onCerrar}>
      <aside className="panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Tu pedido">
        <div className="panel__cabecera">
          <h2>{paso === 'datos' ? 'Tus datos' : paso === 'listo' ? 'Pedido registrado' : 'Tu pedido'}</h2>
          <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        </div>

        {paso === 'carrito' && (
          <>
            <div className="panel__cuerpo">
              {items.length === 0 ? (
                <p className="vacio">Aún no agregas platos a tu pedido.</p>
              ) : (
                <ul className="lista-carrito">
                  {items.map((i) => (
                    <li key={i.id}>
                      <div>
                        <b>{i.nombre}</b>
                        <small>{soles(i.precio)} c/u</small>
                      </div>
                      <div className="contador">
                        <button onClick={() => onCambiar(i.id, -1)} aria-label="Quitar uno">−</button>
                        <span>{i.cantidad}</span>
                        <button onClick={() => onCambiar(i.id, 1)} aria-label="Agregar uno">+</button>
                      </div>
                      <span className="lista-carrito__monto">{soles(i.cantidad * i.precio)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="panel__pie">
              <div className="fila-total"><span>Subtotal</span><b>{soles(subtotal)}</b></div>
              <p className="nota">{textos.carrito_nota}</p>
              <button className="boton boton--bloque" disabled={!items.length} onClick={() => setPaso('datos')}>Continuar</button>
            </div>
          </>
        )}

        {paso === 'datos' && (
          <form onSubmit={enviar} noValidate className="panel__form">
            <div className="panel__cuerpo">
              <Campo etiqueta="Nombre completo *" error={errores.nombre}>
                <input value={f.nombre} onChange={cambiar('nombre')} autoComplete="name" maxLength={120} />
              </Campo>
              <Campo etiqueta="Correo electrónico *" error={errores.email}>
                <input type="email" value={f.email} onChange={cambiar('email')} autoComplete="email" maxLength={120} />
              </Campo>
              <Campo etiqueta="Teléfono / celular *" error={errores.telefono}>
                <input type="tel" value={f.telefono} onChange={cambiar('telefono')} autoComplete="tel" maxLength={15} placeholder="987654321" />
              </Campo>

              <fieldset className="opciones">
                <legend>¿Cómo quieres recibirlo?</legend>
                {negocio.acepta_delivery !== false && (
                  <label className={f.tipo_entrega === 'delivery' ? 'opcion activa' : 'opcion'}>
                    <input type="radio" name="entrega" checked={f.tipo_entrega === 'delivery'} onChange={() => setF({ ...f, tipo_entrega: 'delivery' })} />
                    🛵 Delivery <small>{soles(negocio.costo_delivery)}</small>
                  </label>
                )}
                {negocio.acepta_recojo !== false && (
                  <label className={f.tipo_entrega === 'recojo' ? 'opcion activa' : 'opcion'}>
                    <input type="radio" name="entrega" checked={f.tipo_entrega === 'recojo'} onChange={() => setF({ ...f, tipo_entrega: 'recojo' })} />
                    🏪 Recojo en local <small>Gratis</small>
                  </label>
                )}
              </fieldset>

              {f.tipo_entrega === 'delivery' ? (
                <>
                  <Campo etiqueta="Dirección de entrega *" error={errores.direccion}>
                    <input value={f.direccion} onChange={cambiar('direccion')} autoComplete="street-address" maxLength={200} />
                  </Campo>
                  <Campo etiqueta="Referencia">
                    <input value={f.referencia} onChange={cambiar('referencia')} maxLength={200} placeholder="Piso, dpto., frente a…" />
                  </Campo>
                </>
              ) : (
                <p className="nota">Recoge tu pedido en: <b>{negocio.direccion}</b></p>
              )}

              <Campo etiqueta="Método de pago (al recibir)">
                <select value={f.metodo_pago} onChange={cambiar('metodo_pago')}>
                  {Object.entries(ETIQUETA_PAGO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              </Campo>
              <Campo etiqueta="Comentarios">
                <textarea value={f.comentarios} onChange={cambiar('comentarios')} rows={2} maxLength={500} placeholder="Sin cebolla, cubiertos, etc." />
              </Campo>

              <label className="check">
                <input type="checkbox" checked={f.acepta_politica} onChange={cambiar('acepta_politica')} />
                <span>He leído y acepto la <Link href="/politica-de-privacidad" target="_blank">política de privacidad</Link> *</span>
              </label>
              {errores.acepta_politica && <p className="error">{errores.acepta_politica}</p>}
              <label className="check">
                <input type="checkbox" checked={f.acepta_promociones} onChange={cambiar('acepta_promociones')} />
                <span>Quiero recibir promociones y novedades</span>
              </label>
            </div>
            <div className="panel__pie">
              <div className="fila-total"><span>Subtotal</span><span>{soles(subtotal)}</span></div>
              <div className="fila-total"><span>Envío</span><span>{soles(envio)}</span></div>
              <div className="fila-total fila-total--grande"><span>Total</span><b>{soles(total)}</b></div>
              {errorGeneral && <p className="error">{errorGeneral}</p>}
              <div className="botones">
                <button type="button" className="boton boton--borde" onClick={() => setPaso('carrito')}>Volver</button>
                <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Registrar pedido'}</button>
              </div>
            </div>
          </form>
        )}

        {paso === 'listo' && resultado && (
          <div className="panel__cuerpo listo">
            <div className="listo__icono">✅</div>
            <h3>Pedido {resultado.numero}</h3>
            <p>{textos.pedido_confirmacion}</p>
            <p className="listo__total">Total a pagar: <b>{soles(resultado.total)}</b></p>
            {!resultado.correo_enviado && (
              <p className="nota">No pudimos enviarte el correo de confirmación en este momento, pero tu pedido quedó registrado.</p>
            )}
            <button className="boton" onClick={onCerrar}>Seguir viendo la carta</button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Campo({ etiqueta, error, children }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
      {error && <small className="error">{error}</small>}
    </label>
  );
}
