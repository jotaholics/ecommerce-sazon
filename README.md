# SAZÓN EXPRESS – Ecommerce y Manager

Tienda en línea del restaurante **SAZÓN EXPRESS** y su panel de administración (manager).

- **Web pública** (`/`): banners, categorías, platos, carrito con total, registro del pedido (nombre, correo y teléfono obligatorios; delivery o recojo), asistente virtual (webhook de Make), Libro de Reclamaciones (`/libro-de-reclamaciones`) y política de privacidad.
- **Manager** (`/admin`): Dashboard, Pedidos, Reclamos (con alerta de vencimiento a 15 días hábiles), Productos (crear, editar e importar Excel/CSV), Clientes, Landing (textos, imágenes, colores y banners) y Configuración.

## Tecnología

| Capa | Herramienta |
|---|---|
| Aplicación | Next.js 15 + React 19 (App Router, JavaScript) |
| Base de datos, usuarios e imágenes | Supabase (PostgreSQL + Auth + Storage) |
| Correos | Gmail (relay de Google Apps Script o SMTP) |
| Asistente | Webhook de Make |
| Hosting | Render (Web Service Node) |

## Base de datos (Supabase)

Tablas principales y relaciones:

```
categorias 1──N productos 1──N pedido_detalle N──1 pedidos N──1 clientes
pedidos 1──N pedido_historial_estados
reclamos N──1 clientes (opcional) · reclamos N──1 pedidos (opcional)
configuracion_negocio (fila única) · landing_contenido · banners · feriados · usuarios_admin
```

- **Pedidos**: número automático `SE-000123`, estados `pendiente | atendido | cancelado`, historial de cambios por trigger, precios tomados siempre de la base de datos.
- **Reclamos**: número `LR-AAAA-000001`, fecha de vencimiento calculada con 15 días hábiles (sin sábados, domingos ni la tabla `feriados`), semáforo en la vista `v_reclamos`.
- **Seguridad (RLS)**: el público solo lee el contenido visible (los campos preparación, alérgenos y tiempo de `productos` no son legibles por el rol anónimo). Los pedidos y reclamos se registran únicamente mediante las funciones `crear_pedido` y `crear_reclamo`. Todo lo demás requiere un usuario activo en `usuarios_admin`.
- **Dashboard**: función `dashboard(anio, mes)` (solo administradores). Las ventas consideran solo pedidos atendidos.
- Los datos de demostración (`es_demo = true`, correos `@demo.sazon`) se eliminan desde Configuración.

## Variables de entorno

Ver `.env.example`. En Render:

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon) |
| `NEXT_PUBLIC_SITE_URL` | URL pública del sitio |
| `EMAIL_RELAY_URL` / `EMAIL_RELAY_SECRET` | Relay de Gmail (ver `docs/gmail-relay.gs`) |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Alternativa SMTP (no funciona en Render gratuito) |

## Primer acceso al manager

1. En Supabase → **Authentication → Users → Add user**, crea el usuario con el correo autorizado en `usuarios_admin` (y marca *Auto Confirm User*).
2. Entra a `/admin/login`. Para agregar más administradores usa **Configuración → Usuarios del manager**.
3. Recomendado: en Supabase → Authentication → Sign In / Providers, desactiva **Allow new users to sign up**.

## Asistente virtual (Make)

En **Configuración** pega la URL del webhook de Make. La web envía:

```json
{ "mensaje": "...", "sesion_id": "...", "historial": [...], "carta": [{ "nombre", "categoria", "precio", "descripcion", "alergenos", "tiempo_preparacion_min", "disponible" }], "negocio": {...} }
```

El escenario debe terminar con un módulo **Webhook response** que devuelva texto o `{ "respuesta": "..." }`.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completar valores
npm run dev
```
