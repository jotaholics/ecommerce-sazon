'use client';
import { useState } from 'react';
import Link from 'next/link';
import { fecha } from '@/lib/formato';

const INICIAL = {
  nombre_completo: '', tipo_documento: 'DNI', numero_documento: '', domicilio: '', telefono: '', email: '',
  menor_edad: false, apoderado_nombre: '', apoderado_documento: '',
  tipo_bien: 'producto', monto_reclamado: '', descripcion_bien: '',
  fecha_pedido: '', numero_pedido_referencia: '', tipo: 'reclamo', detalle: '', pedido_consumidor: '',
  acepta_politica: false, acepta_promociones: false,
};

export default function FormReclamo() {
  const [f, setF] = useState(INICIAL);
  const [er, setEr] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [ok, setOk] = useState(null);
  const c = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function validar() {
    const x = {};
    if (f.nombre_completo.trim().length < 3) x.nombre_completo = 'Requerido';
    if (f.numero_documento.trim().length < 6) x.numero_documento = 'Documento no válido';
    if (f.domicilio.trim().length < 5) x.domicilio = 'Requerido';
    if (!/^\+?[0-9 ]{7,15}$/.test(f.telefono.trim())) x.telefono = 'Teléfono no válido';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) x.email = 'Correo no válido';
    if (f.menor_edad && f.apoderado_nombre.trim().length < 3) x.apoderado_nombre = 'Requerido para menores de edad';
    if (f.descripcion_bien.trim().length < 3) x.descripcion_bien = 'Requerido';
    if (f.monto_reclamado && !(Number(f.monto_reclamado) >= 0)) x.monto_reclamado = 'Monto no válido';
    if (f.detalle.trim().length < 10) x.detalle = 'Describe con más detalle (mín. 10 caracteres)';
    if (f.pedido_consumidor.trim().length < 5) x.pedido_consumidor = 'Requerido';
    if (!f.acepta_politica) x.acepta_politica = 'Debes aceptar la política de privacidad';
    setEr(x);
    return Object.keys(x).length === 0;
  }

  async function enviar(e) {
    e.preventDefault();
    setErrorGeneral('');
    if (!validar()) { window.scrollTo({ top: 200, behavior: 'smooth' }); return; }
    setEnviando(true);
    try {
      const r = await fetch('/api/reclamos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'No se pudo registrar.');
      setOk(data);
      setF(INICIAL);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorGeneral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (ok) {
    return (
      <div className="tarjeta listo">
        <div className="listo__icono">✅</div>
        <h2>Registro N.° {ok.numero}</h2>
        <p>Recibimos tu registro. {ok.correo_enviado ? 'Te enviamos una copia a tu correo electrónico.' : 'Guarda este número como constancia.'}</p>
        <p>Te responderemos a más tardar el <b>{fecha(ok.fecha_vencimiento)}</b>.</p>
        <button className="boton" onClick={() => setOk(null)}>Registrar otro</button>
      </div>
    );
  }

  return (
    <form className="form-reclamo" onSubmit={enviar} noValidate>
      <fieldset className="tarjeta">
        <legend>1. Identificación del consumidor reclamante</legend>
        <div className="rejilla">
          <C l="Nombre completo *" e={er.nombre_completo} ancho><input value={f.nombre_completo} onChange={c('nombre_completo')} maxLength={150} /></C>
          <C l="Tipo de documento *">
            <select value={f.tipo_documento} onChange={c('tipo_documento')}>
              <option value="DNI">DNI</option><option value="CE">Carné de extranjería</option>
              <option value="PASAPORTE">Pasaporte</option><option value="RUC">RUC</option>
            </select>
          </C>
          <C l="Número de documento *" e={er.numero_documento}><input value={f.numero_documento} onChange={c('numero_documento')} maxLength={20} /></C>
          <C l="Domicilio *" e={er.domicilio} ancho><input value={f.domicilio} onChange={c('domicilio')} maxLength={250} /></C>
          <C l="Teléfono fijo / celular *" e={er.telefono}><input type="tel" value={f.telefono} onChange={c('telefono')} maxLength={15} /></C>
          <C l="Correo electrónico *" e={er.email}><input type="email" value={f.email} onChange={c('email')} maxLength={120} /></C>
        </div>
        <label className="check"><input type="checkbox" checked={f.menor_edad} onChange={c('menor_edad')} /><span>Soy menor de edad</span></label>
        {f.menor_edad && (
          <div className="rejilla">
            <C l="Nombre del padre, madre o apoderado *" e={er.apoderado_nombre} ancho><input value={f.apoderado_nombre} onChange={c('apoderado_nombre')} maxLength={150} /></C>
            <C l="Documento del apoderado"><input value={f.apoderado_documento} onChange={c('apoderado_documento')} maxLength={20} /></C>
          </div>
        )}
      </fieldset>

      <fieldset className="tarjeta">
        <legend>2. Identificación del bien contratado</legend>
        <div className="radios">
          <label><input type="radio" checked={f.tipo_bien === 'producto'} onChange={() => setF({ ...f, tipo_bien: 'producto' })} /> Producto</label>
          <label><input type="radio" checked={f.tipo_bien === 'servicio'} onChange={() => setF({ ...f, tipo_bien: 'servicio' })} /> Servicio</label>
        </div>
        <div className="rejilla">
          <C l="Monto reclamado (S/)" e={er.monto_reclamado}><input type="number" min="0" step="0.01" value={f.monto_reclamado} onChange={c('monto_reclamado')} /></C>
          <C l="Descripción *" e={er.descripcion_bien} ancho><textarea rows={2} value={f.descripcion_bien} onChange={c('descripcion_bien')} maxLength={500} /></C>
        </div>
      </fieldset>

      <fieldset className="tarjeta">
        <legend>3. Detalle de la reclamación y pedido del consumidor</legend>
        <div className="radios">
          <label><input type="radio" checked={f.tipo === 'reclamo'} onChange={() => setF({ ...f, tipo: 'reclamo' })} /> Reclamo</label>
          <label><input type="radio" checked={f.tipo === 'queja'} onChange={() => setF({ ...f, tipo: 'queja' })} /> Queja</label>
        </div>
        <div className="rejilla">
          <C l="Fecha del pedido"><input type="date" value={f.fecha_pedido} onChange={c('fecha_pedido')} /></C>
          <C l="N.° de pedido (si lo tienes)"><input value={f.numero_pedido_referencia} onChange={c('numero_pedido_referencia')} placeholder="SE-000123" maxLength={30} /></C>
          <C l="Detalle del reclamo o queja *" e={er.detalle} ancho><textarea rows={4} value={f.detalle} onChange={c('detalle')} maxLength={3000} /></C>
          <C l="Pedido del consumidor *" e={er.pedido_consumidor} ancho><textarea rows={3} value={f.pedido_consumidor} onChange={c('pedido_consumidor')} maxLength={2000} placeholder="¿Qué solución esperas?" /></C>
        </div>
      </fieldset>

      <label className="check"><input type="checkbox" checked={f.acepta_politica} onChange={c('acepta_politica')} />
        <span>He leído y acepto la <Link href="/politica-de-privacidad" target="_blank">política de privacidad</Link> *</span></label>
      {er.acepta_politica && <p className="error">{er.acepta_politica}</p>}
      <label className="check"><input type="checkbox" checked={f.acepta_promociones} onChange={c('acepta_promociones')} /><span>Quiero recibir promociones y noticias por correo</span></label>

      {errorGeneral && <p className="error">{errorGeneral}</p>}
      {Object.keys(er).length > 0 && <p className="error">Revisa los campos marcados.</p>}
      <button className="boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar'}</button>
    </form>
  );
}

function C({ l, e, ancho, children }) {
  return (
    <label className={`campo ${ancho ? 'campo--ancho' : ''}`}>
      <span>{l}</span>
      {children}
      {e && <small className="error">{e}</small>}
    </label>
  );
}
