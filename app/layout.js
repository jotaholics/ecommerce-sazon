import './globals.css';
import { Poppins, Inter } from 'next/font/google';
import { cargarTextos } from '@/lib/datosTienda';

const poppins = Poppins({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--fuente-titulos', display: 'swap' });
const inter = Inter({ subsets: ['latin'], variable: '--fuente-texto', display: 'swap' });

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  try {
    const { textos } = await cargarTextos();
    return {
      title: textos.meta_titulo || 'SAZÓN EXPRESS',
      description: textos.meta_descripcion || 'Comida criolla para pedir en línea.',
      icons: textos.logo_url ? { icon: textos.logo_url } : undefined,
    };
  } catch {
    return { title: 'SAZÓN EXPRESS' };
  }
}

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#C62828' };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={`${poppins.variable} ${inter.variable}`}>{children}</body>
    </html>
  );
}
