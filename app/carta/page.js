import Tienda from '../_componentes/Tienda';
import { cargarTienda, estiloColores } from '@/lib/datosTienda';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Carta | SAZÓN EXPRESS' };

export default async function Carta({ searchParams }) {
  const params = await searchParams;
  const datos = await cargarTienda();
  const categoria = typeof params?.categoria === 'string' ? params.categoria : '';
  return (
    <div style={estiloColores(datos.textos)}>
      <Tienda key={categoria} {...datos} modo="carta" categoriaInicial={categoria} banners={[]} />
    </div>
  );
}
