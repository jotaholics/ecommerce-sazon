'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '../_lib';

export default function Login() {
  const { db } = useAdmin();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [msg, setMsg] = useState(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    db.auth.getSession().then(({ data }) => { if (data.session) router.replace('/admin'); });
  }, [db, router]);

  async function entrar(e) {
    e.preventDefault();
    setCargando(true); setMsg(null);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: clave });
    setCargando(false);
    if (error) return setMsg({ tipo: 'error', texto: 'Correo o contraseña incorrectos.' });
    router.replace('/admin');
  }

  async function recuperar() {
    if (!email.trim()) return setMsg({ tipo: 'info', texto: 'Escribe tu correo y vuelve a pulsar "Olvidé mi contraseña".' });
    setCargando(true);
    const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin/restablecer` });
    setCargando(false);
    setMsg(error ? { tipo: 'error', texto: error.message } : { tipo: 'ok', texto: 'Si el correo está registrado, recibirás un enlace para crear una nueva contraseña.' });
  }

  return (
    <div className="login">
      <form className="tarjeta" onSubmit={entrar}>
        <h2>Manager · SAZÓN EXPRESS</h2>
        <p className="suave">Ingresa con tu cuenta de administrador.</p>
        {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
        <label className="campo"><span>Correo</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label className="campo"><span>Contraseña</span><input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" required /></label>
        <button className="boton boton--bloque" disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
        <p style={{ textAlign: 'center' }}><button type="button" className="boton boton--borde boton--chico" onClick={recuperar}>Olvidé mi contraseña</button></p>
      </form>
    </div>
  );
}
