'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabaseNavegador } from '@/lib/supabase';
import { AdminCtx } from './_lib';

const NAV = [
  ['/admin', 'Dashboard', '📊'],
  ['/admin/pedidos', 'Pedidos', '🧾'],
  ['/admin/reclamos', 'Reclamos', '📕'],
  ['/admin/productos', 'Productos', '🍛'],
  ['/admin/clientes', 'Clientes', '👥'],
  ['/admin/landing', 'Landing', '🖼️'],
  ['/admin/configuracion', 'Configuración', '⚙️'],
];
const PUBLICAS = ['/admin/login', '/admin/restablecer'];

export default function AdminLayout({ children }) {
  const ruta = usePathname();
  const router = useRouter();
  const db = supabaseNavegador();
  const [sesion, setSesion] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [estado, setEstado] = useState('cargando'); // cargando | ok | sin-sesion | sin-permiso
  const [contadores, setContadores] = useState({});
  const esPublica = PUBLICAS.includes(ruta);

  const verificar = useCallback(async (s) => {
    setSesion(s);
    if (!s) { setPerfil(null); setEstado('sin-sesion'); return; }
    const { data, error } = await db.rpc('mi_perfil_admin');
    if (error || !data) { setPerfil(null); setEstado('sin-permiso'); return; }
    setPerfil(data);
    setEstado('ok');
  }, [db]);

  useEffect(() => {
    db.auth.getSession().then(({ data }) => verificar(data.session));
    const { data: sub } = db.auth.onAuthStateChange((evento, s) => {
      // setTimeout evita bloquear el cliente de Supabase al llamarlo dentro del callback
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT' || evento === 'USER_UPDATED') setTimeout(() => verificar(s), 0);
      else if (evento === 'TOKEN_REFRESHED') setSesion(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [db, verificar]);

  const refrescarContadores = useCallback(async () => {
    const [p, r] = await Promise.all([
      db.from('pedidos').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'),
      db.from('reclamos').select('id', { count: 'exact', head: true }).neq('estado', 'respondido'),
    ]);
    setContadores({ '/admin/pedidos': p.count || 0, '/admin/reclamos': r.count || 0 });
  }, [db]);

  useEffect(() => {
    if (estado !== 'ok') return undefined;
    refrescarContadores();
    const t = setInterval(refrescarContadores, 60000);
    return () => clearInterval(t);
  }, [estado, refrescarContadores, ruta]);

  useEffect(() => {
    if (!esPublica && estado === 'sin-sesion') router.replace('/admin/login');
  }, [estado, esPublica, router]);

  const ctx = { db, sesion, perfil, refrescarContadores };

  if (esPublica) return <AdminCtx.Provider value={ctx}>{children}</AdminCtx.Provider>;
  if (estado === 'cargando' || estado === 'sin-sesion') return <div className="login"><p style={{ color: '#fff' }}>Cargando…</p></div>;
  if (estado === 'sin-permiso') {
    return (
      <div className="login">
        <div className="tarjeta">
          <h2>Sin acceso</h2>
          <p>Tu usuario ({sesion?.user?.email}) no está autorizado para el manager.</p>
          <button className="boton" onClick={() => db.auth.signOut()}>Cerrar sesión</button>
        </div>
      </div>
    );
  }

  return (
    <AdminCtx.Provider value={ctx}>
      <div className="admin">
        <aside className="admin__lateral">
          <div className="admin__marca">SAZÓN EXPRESS<small>Manager</small></div>
          <nav className="admin__nav">
            {NAV.map(([href, texto, icono]) => {
              const activo = href === '/admin' ? ruta === '/admin' : ruta.startsWith(href);
              return (
                <Link key={href} href={href} className={activo ? 'activo' : ''}>
                  <span>{icono} {texto}</span>
                  {contadores[href] > 0 && <span className="contador-nav">{contadores[href]}</span>}
                </Link>
              );
            })}
            <a href="/" target="_blank" rel="noreferrer"><span>🌐 Ver la web</span></a>
          </nav>
          <div className="admin__usuario">
            {perfil?.nombre || 'Administrador'}<br /><span className="suave">{perfil?.email}</span>
            <button onClick={async () => { await db.auth.signOut(); router.replace('/admin/login'); }}>Cerrar sesión</button>
          </div>
        </aside>
        <main className="admin__principal">{children}</main>
      </div>
    </AdminCtx.Provider>
  );
}
