import Encabezado from '../_componentes/Encabezado';
import BotonWhatsapp from '../_componentes/BotonWhatsapp';
import Pie from '../_componentes/Pie';
import { cargarTextos, estiloColores } from '@/lib/datosTienda';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Política de privacidad | SAZÓN EXPRESS' };

function textoBase(n) {
  return `En cumplimiento de la Ley N.° 29733, Ley de Protección de Datos Personales, y su Reglamento, ${n.razon_social || 'SAZÓN EXPRESS'} (RUC ${n.ruc || ''}), con domicilio en ${n.direccion || ''}, informa que los datos personales que nos proporcionas (nombre, correo electrónico, teléfono, dirección y, en el Libro de Reclamaciones, documento de identidad y domicilio) serán incorporados a un banco de datos de su titularidad.

Finalidades: (i) registrar, preparar, entregar y comunicar el estado de tus pedidos; (ii) atender los reclamos y quejas registrados en el Libro de Reclamaciones conforme al Código de Protección y Defensa del Consumidor; (iii) elaborar estadísticas internas de ventas; y (iv) solo si lo autorizas expresamente, enviarte promociones y novedades.

Tus datos se conservarán mientras sean necesarios para estas finalidades y para cumplir obligaciones legales. No los vendemos ni los cedemos a terceros, salvo a proveedores que nos prestan servicios tecnológicos (alojamiento web, base de datos y correo electrónico) bajo obligaciones de confidencialidad, o cuando una autoridad lo requiera.

Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO), así como revocar tu consentimiento para promociones, escribiendo a ${n.email_contacto || 'nuestro correo de contacto'}. Si consideras que no fueron atendidos, puedes acudir a la Autoridad Nacional de Protección de Datos Personales.`;
}

export default async function Privacidad() {
  const { textos, negocio } = await cargarTextos();
  const texto = textos.privacidad_texto || textoBase(negocio);
  return (
    <div style={estiloColores(textos)}>
      <Encabezado textos={textos} mostrarCarrito={false} />
      <main className="seccion">
        <div className="contenedor contenedor--angosto texto-legal">
          <h1 className="titulo-seccion">Política de privacidad</h1>
          {texto.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </main>
      <Pie textos={textos} negocio={negocio} />
      <BotonWhatsapp numero={negocio.whatsapp} />
    </div>
  );
}
