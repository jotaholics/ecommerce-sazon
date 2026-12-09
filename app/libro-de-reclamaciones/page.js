import Encabezado from '../_componentes/Encabezado';
import BotonWhatsapp from '../_componentes/BotonWhatsapp';
import Pie from '../_componentes/Pie';
import FormReclamo from './FormReclamo';
import { cargarTextos, estiloColores } from '@/lib/datosTienda';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Libro de Reclamaciones | SAZÓN EXPRESS' };

export default async function LibroReclamaciones() {
  const { textos, negocio } = await cargarTextos();
  const hoy = new Date().toLocaleDateString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric' });
  return (
    <div style={estiloColores(textos)}>
      <Encabezado textos={textos} mostrarCarrito={false} />
      <main className="seccion">
        <div className="contenedor contenedor--angosto">
          <h1 className="titulo-seccion">📕 Libro de Reclamaciones</h1>
          <p className="subtitulo-seccion">{textos.reclamos_intro}</p>
          <div className="tarjeta datos-proveedor">
            <div><span>Fecha de registro</span><b>{hoy}</b></div>
            <div><span>Razón social</span><b>{negocio.razon_social}</b></div>
            <div><span>RUC</span><b>{negocio.ruc}</b></div>
            <div><span>Dirección</span><b>{negocio.direccion}</b></div>
          </div>
          <FormReclamo />
          <div className="notas-legales">
            <p><b>Reclamo:</b> disconformidad relacionada a los productos o servicios.</p>
            <p><b>Queja:</b> disconformidad no relacionada a los productos o servicios; o malestar o descontento respecto a la atención al público.</p>
            <p>La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.</p>
            <p>El proveedor deberá dar respuesta al reclamo o queja en un plazo no mayor a {negocio.plazo_reclamo_dias_habiles || 15} días hábiles.</p>
          </div>
        </div>
      </main>
      <Pie textos={textos} negocio={negocio} />
      <BotonWhatsapp numero={negocio.whatsapp} />
    </div>
  );
}
