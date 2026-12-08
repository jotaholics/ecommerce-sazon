'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin, llamarApi } from '../_lib';
import { fecha } from '@/lib/formato';

export default function Configuracion() {
  const { db, sesion, perfil } = useAdmin();
  const [cfg, setCfg] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [feriados, setFeriados] = useState([]);
  const [nuevoUsuario, setNuevoUsuario] = useState({ email: '', nombre: '', rol: 'admin' });
  const [nuevoFeriado, setNuevoFeriado] = useState({ fecha: '', descripcion: '' });
  const [msg, setMsg] = useState(null);

  const cargar = useCallback(async () => {
    const [c, u, f] = await Promise.all([
      db.from('configuracion_negocio').select('*').eq('id', 1).single(),
      db.from('usuarios_admin').select('*').order('id'),
      db.from('feriados').select('*').gte('fecha', new Date().toISOString().slice(0, 10)).order('fecha'),
    ]);
    setCfg(c.data); setUsuarios(u.data || []); setFeriados(f.data || []);
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);

  const c = (k) => (e) => setCfg({ ...cfg, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const aviso = (error, ok) => setMsg(error ? { tipo: 'error', texto: error.message || String(error) } : { tipo: 'ok', texto: ok });

  async function guardarNegocio(e) {
    e.preventDefault();
    if (!/^\d{11}$/.test(cfg.ruc)) return aviso('El RUC debe tener 11 dígitos.');
    const { id, updated_at, ...datos } = cfg; // eslint-disable-line no-unused-vars
    datos.costo_delivery = Number(datos.costo_delivery) || 0;
    ['plazo_reclamo_dias_habiles', 'alerta_reclamo_amarilla_dias', 'alerta_reclamo_roja_dias'].forEach((k) => { datos[k] = Number(datos[k]) || 0; });
    ['telefono', 'whatsapp', 'email_contacto', 'webhook_asistente_url'].forEach((k) => { if (!datos[k]) datos[k] = null; });
    const { error } = await db.from('configuracion_negocio').update(datos).eq('id', 1);
    aviso(error, 'Datos del negocio guardados.');
  }

  async function agregarUsuario(e) {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nuevoUsuario.email)) return aviso('Correo no válido.');
    const { error } = await db.from('usuarios_admin').insert({ ...nuevoUsuario, email: nuevoUsuario.email.trim().toLowerCase() });
    aviso(error, 'Usuario autorizado. Créale su acceso en Supabase (Authentication → Users → Add user) o pídele usar "Olvidé mi contraseña" después de crearlo.');
    setNuevoUsuario({ email: '', nombre: '', rol: 'admin' });
    cargar();
  }
  async function alternarUsuario(u) {
    if (u.email === perfil?.email) return aviso('No puedes desactivar tu propio usuario.');
    const { error } = await db.from('usuarios_admin').update({ activo: !u.activo }).eq('id', u.id);
    aviso(error, 'Usuario actualizado.'); cargar();
  }

  async function agregarFeriado(e) {
    e.preventDefault();
    if (!nuevoFeriado.fecha || !nuevoFeriado.descripcion.trim()) return aviso('Completa fecha y descripción.');
    const { error } = await db.from('feriados').insert(nuevoFeriado);
    aviso(error, 'Feriado agregado. Se aplicará a los reclamos que se registren desde ahora.');
    setNuevoFeriado({ fecha: '', descripcion: '' }); cargar();
  }
  async function quitarFeriado(f) {
    const { error } = await db.from('feriados').delete().eq('fecha', f.fecha);
    aviso(error, 'Feriado eliminado.'); cargar();
  }

  async function probarCorreo() {
    setMsg({ tipo: 'info', texto: 'Enviando correo de prueba…' });
    try {
      const r = await llamarApi(sesion, '/api/admin/probar-correo');
      aviso(r.ok ? null : `No se pudo enviar (${r.modo}): ${r.error}`, `Correo de prueba enviado a ${perfil.email} (${r.modo}).`);
    } catch (err) { aviso(err); }
  }

  async function borrarDemo() {
    if (!window.confirm('Se eliminarán todos los pedidos y clientes de demostración. Esta acción no se puede deshacer. ¿Continuar?')) return;
    const { data, error } = await db.rpc('eliminar_datos_demo');
    aviso(error, data ? `Se eliminaron ${data.pedidos_eliminados} pedidos y ${data.clientes_eliminados} clientes de demostración.` : '');
  }

  if (!cfg) return <p>Cargando…</p>;
  return (
    <>
      <div className="admin__titulo"><h1>Configuración</h1></div>
      {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}

      <form className="panel-admin" onSubmit={guardarNegocio} style={{ marginBottom: 16 }}>
        <h3>Datos del negocio</h3>
        <div className="formulario-admin">
          <label className="campo"><span>Nombre comercial</span><input value={cfg.nombre_comercial} onChange={c('nombre_comercial')} /></label>
          <label className="campo"><span>Razón social</span><input value={cfg.razon_social} onChange={c('razon_social')} /></label>
          <label className="campo"><span>RUC</span><input value={cfg.ruc} onChange={c('ruc')} maxLength={11} /></label>
          <label className="campo"><span>Dirección</span><input value={cfg.direccion_fiscal} onChange={c('direccion_fiscal')} /></label>
          <label className="campo"><span>Teléfono</span><input value={cfg.telefono || ''} onChange={c('telefono')} /></label>
          <label className="campo"><span>WhatsApp</span><input value={cfg.whatsapp || ''} onChange={c('whatsapp')} placeholder="51987654321" /></label>
          <label className="campo"><span>Correo de contacto (visible en la web)</span><input value={cfg.email_contacto || ''} onChange={c('email_contacto')} /></label>
          <label className="campo"><span>Correo que recibe los pedidos nuevos</span><input value={cfg.email_notificaciones_pedidos} onChange={c('email_notificaciones_pedidos')} /></label>
          <label className="campo"><span>Correo del encargado del libro de reclamaciones</span><input value={cfg.email_reclamos} onChange={c('email_reclamos')} /></label>
          <label className="campo"><span>Costo de delivery (S/)</span><input type="number" step="0.01" min="0" value={cfg.costo_delivery} onChange={c('costo_delivery')} /></label>
          <div className="campo"><span>Tipos de entrega</span>
            <label className="interruptor"><input type="checkbox" checked={cfg.acepta_delivery} onChange={c('acepta_delivery')} /> Delivery</label>
            <label className="interruptor"><input type="checkbox" checked={cfg.acepta_recojo} onChange={c('acepta_recojo')} /> Recojo en local</label>
          </div>
          <label className="campo"><span>Plazo de respuesta de reclamos (días hábiles)</span><input type="number" value={cfg.plazo_reclamo_dias_habiles} onChange={c('plazo_reclamo_dias_habiles')} /></label>
          <label className="campo"><span>Alerta amarilla (días hábiles restantes)</span><input type="number" value={cfg.alerta_reclamo_amarilla_dias} onChange={c('alerta_reclamo_amarilla_dias')} /></label>
          <label className="campo"><span>Alerta roja (días hábiles restantes)</span><input type="number" value={cfg.alerta_reclamo_roja_dias} onChange={c('alerta_reclamo_roja_dias')} /></label>
          <label className="campo campo--ancho"><span>URL del webhook de Make (asistente virtual)</span><input value={cfg.webhook_asistente_url || ''} onChange={c('webhook_asistente_url')} placeholder="https://hook.us1.make.com/…" /></label>
          <label className="interruptor"><input type="checkbox" checked={cfg.asistente_activo} onChange={c('asistente_activo')} /> Asistente virtual activo</label>
        </div>
        <div className="acciones"><button className="boton">Guardar</button><button type="button" className="boton boton--borde" onClick={probarCorreo}>Enviar correo de prueba</button></div>
      </form>

      <div className="paneles">
        <div className="panel-admin">
          <h3>Usuarios del manager</h3>
          <table className="tabla">
            <thead><tr><th>Correo</th><th>Nombre</th><th>Rol</th><th>Activo</th></tr></thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}><td>{u.email}</td><td>{u.nombre}</td><td>{u.rol}</td>
                  <td><input type="checkbox" checked={u.activo} onChange={() => alternarUsuario(u)} aria-label="Activo" /></td></tr>
              ))}
            </tbody>
          </table>
          <form className="acciones" onSubmit={agregarUsuario}>
            <input className="entrada" style={{ flex: 2 }} placeholder="correo@ejemplo.com" value={nuevoUsuario.email} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, email: e.target.value })} />
            <input className="entrada" style={{ flex: 1 }} placeholder="Nombre" value={nuevoUsuario.nombre} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })} />
            <button className="boton boton--chico">Autorizar</button>
          </form>
        </div>
        <div className="panel-admin">
          <h3>Feriados (para el plazo de reclamos)</h3>
          <div style={{ maxHeight: 240, overflowY: 'auto' }}>
            <table className="tabla">
              <tbody>
                {feriados.map((f) => (
                  <tr key={f.fecha}><td>{fecha(f.fecha)}</td><td>{f.descripcion}</td><td><button className="boton boton--borde boton--chico" onClick={() => quitarFeriado(f)}>Quitar</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <form className="acciones" onSubmit={agregarFeriado}>
            <input className="entrada" type="date" value={nuevoFeriado.fecha} onChange={(e) => setNuevoFeriado({ ...nuevoFeriado, fecha: e.target.value })} />
            <input className="entrada" style={{ flex: 1 }} placeholder="Descripción" value={nuevoFeriado.descripcion} onChange={(e) => setNuevoFeriado({ ...nuevoFeriado, descripcion: e.target.value })} />
            <button className="boton boton--chico">Agregar</button>
          </form>
        </div>
      </div>

      <div className="panel-admin">
        <h3>Datos de demostración</h3>
        <p className="suave">El sistema incluye pedidos y clientes ficticios (correo @demo.sazon) para que el Dashboard muestre información. Elimínalos antes de empezar a operar.</p>
        <button className="boton boton--peligro" onClick={borrarDemo}>Eliminar datos de demostración</button>
      </div>
    </>
  );
}
