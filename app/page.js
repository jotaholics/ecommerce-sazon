import Tienda from './_componentes/Tienda';
import { cargarTienda, estiloColores } from '@/lib/datosTienda';

export const dynamic = 'force-dynamic';

export default async function Inicio() {
  const datos = await cargarTienda();
  return (
    <div style={estiloColores(datos.textos)}>
      <Tienda {...datos} />
    </div>
  );
}
