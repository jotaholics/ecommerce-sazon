export default function BotonWhatsapp({ numero, mensaje = 'Hola SAZÓN EXPRESS, quisiera hacer una consulta.' }) {
  const digitos = String(numero || '').replace(/\D/g, '');
  if (!digitos) return null;
  const completo = digitos.length === 9 ? `51${digitos}` : digitos; // celular peruano sin código de país
  return (
    <a className="whatsapp-boton" href={`https://wa.me/${completo}?text=${encodeURIComponent(mensaje)}`}
      target="_blank" rel="noreferrer" aria-label="Escríbenos por WhatsApp">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="currentColor">
        <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.3.67 4.53 1.93 6.45L4 29l7.85-2.02a12.1 12.1 0 0 0 4.19.74c6.63 0 12.03-5.33 12.03-11.9C28.07 8.33 22.67 3 16.04 3Zm0 21.7c-1.33 0-2.64-.25-3.86-.73l-.28-.11-4.66 1.2 1.24-4.5-.18-.29a9.6 9.6 0 0 1-1.5-5.17c0-5.4 4.44-9.8 9.9-9.8 5.45 0 9.89 4.4 9.89 9.8 0 5.41-4.44 9.6-9.9 9.6Zm5.43-7.2c-.3-.15-1.76-.86-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.15-.17.2-.35.22-.65.08-.3-.15-1.26-.46-2.4-1.46-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.45.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.01-1.04 2.47 0 1.45 1.07 2.86 1.22 3.06.15.2 2.1 3.17 5.08 4.45.71.3 1.27.49 1.7.62.72.23 1.37.2 1.88.12.57-.08 1.76-.71 2-1.4.25-.69.25-1.28.18-1.4-.08-.13-.28-.2-.57-.35Z" />
      </svg>
    </a>
  );
}
