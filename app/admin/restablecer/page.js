'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '../_lib';

export default function Restablecer() {
  const { db } = useAdmin();
  const router = useRouter();
  const [listo, setListo] = useState(false);
  const [clave, setClave] = useState('');
  const [clave2, setClave2] = useState('');
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    // El enlace del correo inicia una sesión temporal de recuperación
    const { data: sub } = db.auth.onAuthStateChange((evento) => { if (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_IN') setListo(true); });
    db.auth.getSession().then(({ data }) => { if (data.session) setListo(true); });
    return () => sub.subscription.unsubscribe();
  }, [db]);

  async function guardar(e) {
    e.preventDefault();
    if (clave.length < 8) return setMsg({ tipo: 'error', texto: 'La contraseña debe tener al menos 8 caracteres.' });
    if (clave !== clave2) return setMsg({ tipo: 'error', texto: 'Las contraseñas no coinciden.' });
    const { error } = await db.auth.updateUser({ password: clave });
    if (error) return setMsg({ tipo: 'error', texto: error.message });
    setMsg({ tipo: 'ok', texto: 'Contraseña actualizada. Redirigiendo…' });
    setTimeout(() => router.replace('/admin'), 1200);
  }

  return (
    <div className="login">
      <form className="tarjeta" onSubmit={guardar}>
        <h2>Nueva contraseña</h2>
        {!listo && <div className="aviso aviso--info">Abre esta página desde el enlace que te llegó por correo.</div>}
        {msg && <div className={`aviso aviso--${msg.tipo}`}>{msg.texto}</div>}
        <label className="campo"><span>Nueva contraseña</span><input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="new-password" /></label>
        <label className="campo"><span>Repite la contraseña</span><input type="password" value={clave2} onChange={(e) => setClave2(e.target.value)} autoComplete="new-password" /></label>
        <button className="boton boton--bloque" disabled={!listo}>Guardar</button>
      </form>
    </div>
  );
}
