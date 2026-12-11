'use client';
import { useEffect, useRef } from 'react';

/** Se reproduce sin sonido y en bucle solo mientras está en pantalla; con los controles se activa el audio. */
export default function VideoPreparacion({ src, poster, titulo }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true; // los navegadores solo permiten autoplay sin sonido
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pausadoPorScroll = true; // si lo pausa el cliente, no se reanuda solo
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) {
        if (pausadoPorScroll) video.play().catch(() => { /* queda la portada con el botón de play */ });
        pausadoPorScroll = false;
      } else if (!video.paused) {
        pausadoPorScroll = true;
        video.pause();
      }
    }, { threshold: 0.35 });
    observador.observe(video);
    return () => observador.disconnect();
  }, [src]);

  return (
    <video ref={ref} className="preparacion__video" src={src} poster={poster || undefined}
      preload="none" loop playsInline controls controlsList="nodownload" aria-label={titulo} />
  );
}
