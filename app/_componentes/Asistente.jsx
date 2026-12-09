'use client';
import { useEffect, useRef, useState } from 'react';

export default function Asistente({ textos = {}, activo }) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [sesion] = useState(() => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())));
  const fin = useRef(null);

  useEffect(() => {
    if (abierto && mensajes.length === 0) {
      setMensajes([{ de: 'bot', texto: textos.asistente_bienvenida || '¡Hola! ¿En qué te ayudo?' }]);
    }
  }, [abierto]); // eslint-disable-line
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth' }); }, [mensajes, cargando]);

  async function enviar(e) {
    e.preventDefault();
    const t = texto.trim();
    if (!t || cargando) return;
    const nuevos = [...mensajes, { de: 'yo', texto: t }];
    setMensajes(nuevos);
    setTexto('');
    if (!activo) {
      setMensajes([...nuevos, { de: 'bot', texto: 'Nuestro asistente virtual estará disponible muy pronto. Mientras tanto, revisa la carta o escríbenos.' }]);
      return;
    }
    setCargando(true);
    try {
      const r = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: t, sesion_id: sesion, historial: nuevos.slice(-10) }),
      });
      const data = await r.json();
      setMensajes([...nuevos, { de: 'bot', texto: data.respuesta || data.error || 'No pude responder en este momento.' }]);
    } catch {
      setMensajes([...nuevos, { de: 'bot', texto: 'No pude conectarme. Intenta nuevamente en unos segundos.' }]);
    } finally {
      setCargando(false);
    }
  }

  return (
    <>
      <button className="asistente-boton" onClick={() => setAbierto(!abierto)} aria-label="Asistente virtual">
        {abierto ? '×' : '💬'}
        {!abierto && <span className="asistente-boton__texto">¿Te ayudo a elegir?</span>}
      </button>
      {abierto && (
        <div className="asistente" role="dialog" aria-label={textos.asistente_titulo || 'Asistente'}>
          <div className="asistente__cabecera">
            <b>{textos.asistente_titulo || 'Asistente'}</b>
            <small>Consultas sobre nuestros platos: ingredientes, alérgenos y tiempos</small>
          </div>
          <div className="asistente__mensajes">
            {mensajes.map((m, i) => <div key={i} className={`burbuja ${m.de}`}>{m.de === 'bot' ? <TextoFormateado texto={m.texto} /> : m.texto}</div>)}
            {cargando && <div className="burbuja bot escribiendo">Escribiendo…</div>}
            <div ref={fin} />
          </div>
          <p className="asistente__nota">Para pedir, agrega los platos desde la carta con el botón «Agregar».</p>
          <form className="asistente__form" onSubmit={enviar}>
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe tu pregunta…" maxLength={500} aria-label="Mensaje" />
            <button className="boton boton--chico" disabled={cargando || !texto.trim()}>Enviar</button>
          </form>
        </div>
      )}
    </>
  );
}

/**
 * Muestra el Markdown básico que devuelve Make de forma limpia:
 * **negrita**, viñetas (* - •), listas numeradas y precios "S/ 00" resaltados. Sin usar HTML.
 */
function enLinea(linea) {
  const limpia = linea.replace(/(^|\s)[*_](\S[^*_]*\S|\S)[*_](?=\s|[.,;:!?)]|$)/g, '$1$2'); // *cursiva* → texto
  return limpia.split(/\*\*(.+?)\*\*/g).flatMap((parte, i) => {
    if (i % 2) return [<b key={`b${i}`}>{parte.replace(/\*/g, '')}</b>];
    return parte.replace(/\*{1,}/g, '').split(/(S\/\s?\d+(?:[.,]\d{1,2})?)/g)
      .map((p, k) => (k % 2 ? <span key={`p${i}-${k}`} className="burbuja__precio">{p}</span> : p));
  });
}
function TextoFormateado({ texto }) {
  const bloques = [];
  let lista = null;
  String(texto || '').replace(/\r/g, '').split('\n').forEach((linea, i) => {
    const vineta = linea.match(/^\s*(?:[*\-•]|\d+[.)])\s+(.*)$/);
    const titulo = linea.match(/^\s*#{1,6}\s+(.*)$/);
    if (vineta) {
      if (!lista) { lista = []; bloques.push({ tipo: 'lista', items: lista, key: i }); }
      lista.push(vineta[1]);
      return;
    }
    lista = null;
    if (titulo) bloques.push({ tipo: 'titulo', texto: titulo[1], key: i });
    else if (linea.trim()) bloques.push({ tipo: 'parrafo', texto: linea.trim(), key: i });
  });
  return bloques.map((b) => {
    if (b.tipo === 'lista') return <ul key={b.key} className="burbuja__lista">{b.items.map((t, j) => <li key={j}>{enLinea(t)}</li>)}</ul>;
    if (b.tipo === 'titulo') return <p key={b.key}><b>{b.texto.replace(/\*/g, '')}</b></p>;
    return <p key={b.key}>{enLinea(b.texto)}</p>;
  });
}