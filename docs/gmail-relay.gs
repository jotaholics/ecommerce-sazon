/**
 * Relay de correo con Gmail para SAZÓN EXPRESS (Google Apps Script).
 *
 * Por qué: Render (plan gratuito) bloquea los puertos SMTP, así que la app envía
 * los correos por HTTPS a este script, que los manda desde tu cuenta de Gmail.
 *
 * Instalación (5 minutos):
 * 1. Entra a https://script.google.com con la cuenta de Gmail que enviará los correos.
 * 2. Nuevo proyecto → pega este código → guarda.
 * 3. Configuración del proyecto (⚙️) → Propiedades del script → Agregar:
 *      SECRET = una clave larga y aleatoria (la misma que pondrás en EMAIL_RELAY_SECRET en Render).
 * 4. Implementar → Nueva implementación → Tipo: Aplicación web
 *      Ejecutar como: Yo   |   Quién tiene acceso: Cualquier usuario
 *    Autoriza los permisos que pida Google.
 * 5. Copia la URL que termina en /exec y ponla en EMAIL_RELAY_URL en Render.
 *
 * Límite de Gmail gratuito: ~100 destinatarios por día.
 */
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var secreto = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secreto || d.secret !== secreto) return responder({ ok: false, error: 'No autorizado' });
    if (!d.to || !d.subject) return responder({ ok: false, error: 'Faltan datos' });
    var opciones = { to: d.to, subject: d.subject, htmlBody: d.htmlBody || '', name: d.name || 'SAZÓN EXPRESS' };
    if (d.replyTo) opciones.replyTo = d.replyTo;
    MailApp.sendEmail(opciones);
    return responder({ ok: true, restantes: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return responder({ ok: false, error: String(err) });
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
