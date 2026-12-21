# Maison Dao · Instrucciones completas

Guía para usar, publicar, conectar y mantener tu tienda de velas artesanales con diseñador de patrones.

> **Resumen rápido**
>
> - **Tienda publicada en Vercel (modo demo, backend `/api` activo):** https://maison-dao.vercel.app/
> - **Espejo estático en GitHub Pages:** https://fernandezangjesus2908.github.io/
> - **Código:** https://github.com/fernandezangjesus2908/fernandezangjesus2908.github.io
> - **Para vender de verdad:** la infraestructura ya está publicada en Vercel; solo faltan tus credenciales de Mercado Pago, WhatsApp, analítica y AdSense. Se cargan como variables de entorno en Vercel y se hace Redeploy. Todo está explicado abajo paso a paso.
> - **Tiempo estimado para activar todo:** 20–30 minutos.

---

## Índice

1. [Estado actual y qué falta](#1-estado-actual-y-qué-falta)
2. [Mapa del proyecto](#2-mapa-del-proyecto)
3. [Probar y editar en tu computador](#3-probar-y-editar-en-tu-computador)
4. [Variables de entorno](#4-variables-de-entorno)
5. [Publicar en línea](#5-publicar-en-línea)
6. [Conectar Mercado Pago](#6-conectar-mercado-pago)
7. [Conectar WhatsApp Business](#7-conectar-whatsapp-business)
8. [Activar Google AdSense](#8-activar-google-adsense)
9. [Tracking y analítica](#9-tracking-y-analítica)
10. [Cómo funciona el diseñador y el patrón del taller](#10-cómo-funciona-el-diseñador-y-el-patrón-del-taller)
11. [Cambiar productos, precios, fotos y textos](#11-cambiar-productos-precios-fotos-y-textos)
12. [Checklist antes de abrir al público](#12-checklist-antes-de-abrir-al-público)
13. [Solución de problemas](#13-solución-de-problemas)
14. [Seguridad y privacidad](#14-seguridad-y-privacidad)
15. [Qué necesito de ti para terminar la publicación](#15-qué-necesito-de-ti-para-terminar-la-publicación)

---

## 1. Estado actual y qué falta

### Lo que ya está hecho y funcionando

- **Tienda completa** con estética de marca Maison Dao: portada, colección, diario (4 artículos), políticas/FAQ, 404 y diseño responsive (móvil, tablet y escritorio).
- **Catálogo real** con tus 6 piezas fotografiadas:
  - Ramo Mandarina · $916.00 MXN
  - Dúo de Rosas · $976.00 MXN
  - Peonía Coral · $1,066.00 MXN
  - Rosa Latte · $588.00 MXN
  - Trío de Copos · $1,075.00 MXN
  - Nacimiento Belén · $748.00 MXN (el pesebre de cera marfil con hojas verdes y flores blancas; nunca se llama “piña”).
- **Diseñador `/diseno`**:
  - 6 figuras: Peonía, Rosa, Rosa mini, Osito, Copo de nieve y Nacimiento.
  - 8 colores: Marfil, Durazno, Coral, Rosa, Malva, Mandarina, Latte y Moka.
  - 3 recipientes: Vaso Redondo ($399.00 MXN, 10 espacios), Fuente Ovalada ($549.00 MXN, 11 espacios) y Vaso Cuadrado ($449.00 MXN, 8 espacios).
  - Arrastrar desde la paleta al recipiente **o** tocar para agregar; mover figuras dentro del vaso; girar ±15°; duplicar; traer al frente; eliminar; cambiar color de la figura seleccionada.
  - Control de capacidad, precio en vivo, presets de inspiración, borrador guardado automáticamente en el navegador y URL compartible (`/diseno?d=...`).
  - Teclado: flechas para mover, `R` o `[` `]` para girar, `Supr` para eliminar.
- **Patrón para el taller `/patron?d=...&pedido=...`**: hoja imprimible con vista del arreglo, recipiente, piezas agrupadas, orden de montaje (posición, rotación y capa) y checklist de entrega. Se genera automáticamente al agregar un diseño personalizado o un pedido por WhatsApp.
- **Compra**:
  - Carrito persistente con cantidades y envío gratis desde $1,299.00 MXN (envío $149.00 MXN; retiro coordinado sin costo).
  - Checkout con validación, Mercado Pago (Checkout Pro con la nueva **API de Orders**) y pedido por WhatsApp con mensaje prellenado.
  - Si Mercado Pago no está configurado o falla, el pedido se guarda y continúa por WhatsApp (o muestra la vista previa del mensaje en modo demo).
  - Páginas de confirmación `/pedido/:id` y resultado de pago `/pago/exito | pendiente | error`.
- **Backend serverless para Vercel**:
  - `POST /api/mp/preference`: crea la **orden de pago** en la nueva API de Orders de Mercado Pago (`POST /v1/orders`) recalculando **todos los precios en el servidor** (no confía en el precio del navegador), valida el patrón y su capacidad. Conserva la ruta `/api/mp/preference` por compatibilidad, aunque internamente usa Orders API.
  - `GET /api/mp/status?order_id=...`: consulta la orden real en Mercado Pago (`GET /v1/orders/{id}`); también acepta `?payment_id=...` numérico para integraciones legacy.
  - `POST /api/mp/webhook`: valida la firma `x-signature` (HMAC SHA-256), consulta la orden (evento `order` de Orders API) o el pago legacy (evento `payment`) y notifica al taller.
  - `POST /api/orders`: registra/reenvía pedidos por webhook opcional (`ORDER_WEBHOOK_URL`) y/o aviso por WhatsApp Cloud API.
  - `GET /api/health`: dice qué integraciones están activas sin exponer secretos.
- **Publicidad Google AdSense**: 3 ubicaciones listas (portada, colección y artículo), `ads.txt` automático, metadato de verificación y consentimiento previo. **Aún no hay anuncios reales** porque falta tu ID de editor y la aprobación de Google.
- **Tracking**: GA4, GTM y Meta Pixel opcionales; Consent Mode v2 con todo denegado por defecto; captura de UTM, `gclid` y `fbclid`; eventos de comercio electrónico y de WhatsApp; compra contada una sola vez.
- **Enfoque México:** precios en pesos mexicanos (MXN), 32 estados de la República, teléfonos +52, referencias legales mexicanas (LFPC/PROFECO y LFPDPPP) y textos de envío nacionales.
- **Privacidad de la dirección y geolocalización:** en el checkout la persona puede pulsar **Usar mi ubicación** para que el navegador le pida permiso y, con él, sugerir automáticamente su estado y municipio. Las coordenadas se redondean a 3 decimales (~110 m), se envían una sola vez a BigDataCloud para traducirlas a estado/municipio y **no se guardan ni se envían a analítica**. La dirección completa solo se usa para coordinar la entrega (Mercado Pago, WhatsApp y el despacho); los eventos de analítica nunca incluyen dirección, teléfono ni nombre. Los datos de prueba en `tests/` y `scripts/` son ficticios (`Cliente Prueba`, `Calle de Prueba 000`, etc.).
- **Pruebas automáticas**: 8 comprobaciones de API (`npm run test:api`) y 5 pruebas de navegador (`npm run test:e2e`), todas aprobadas al momento de entregar.

### Lo que falta y por qué

| Pendiente | Por qué falta | Quién lo hace |
|---|---|---|
| Publicar en **Vercel** | ✅ **Hecho:** https://maison-dao.vercel.app/ ya está en línea con el backend `/api` activo y en modo demo. Falta instalar la GitHub App de Vercel para auto-deploy en cada push (opcional; mientras tanto se publica con `npx vercel --prod`). | Listo / opcional |
| **Mercado Pago** real | Necesita tu `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` (secretos de tu cuenta). | Tú, siguiendo la sección 6 |
| **WhatsApp** real | Necesita tu número de WhatsApp Business. | Tú, sección 7 |
| **AdSense** | Necesita tu cuenta de AdSense aprobada y los IDs de editor/bloques. | Tú, sección 8 |
| **Analítica** | Necesita tu ID de GA4 / GTM / Meta Pixel. | Tú, sección 9 |
| Dominio propio (opcional) | No se compró ningún dominio. | Tú, sección 5.4 |

> **Importante:** la tienda ya está publicada en **Vercel** (`https://maison-dao.vercel.app/`) con sus funciones `/api` operativas, pero corre en **modo demo** porque aún no tiene tus credenciales reales. Puedes navegar, diseñar, agregar al carrito y ver el flujo completo; al pulsar “Pagar con Mercado Pago” el servidor responde `503 mp_not_configured` y el pedido pasa a la vista previa de WhatsApp. Los pedidos quedan guardados solo en el navegador de quien visita y **no se cobra dinero real** hasta que cargues `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, tu `VITE_WHATSAPP_NUMBER` y pongas `VITE_DEMO_MODE=false` (secciones 6 y 7). La dirección de GitHub Pages (`https://fernandezangjesus2908.github.io/`) es solo un espejo estático de la misma vista demo.

---

## 2. Mapa del proyecto

Todo vive dentro de `maison-dao/` (la carpeta hermana `modern-cv` con tus archivos de CV no se tocó).

```text
maison-dao/
├── index.html                  Metadatos base, Consent Mode v2 y carga de la app
├── vercel.json                 Configuración de Vercel (SPA + funciones /api)
├── vite.config.ts              Build, sitemap, robots, ads.txt, 404 y rutas estáticas
├── public/
│   ├── fotos/                  Tus fotos procesadas en WebP (900×900 aprox.)
│   ├── og-image.png            Imagen para compartir en WhatsApp/redes (1200×630)
│   └── favicon.svg
├── src/
│   ├── config.ts               URLs, moneda, envío, IDs de analítica/AdSense
│   ├── data/figures.ts         Figuras, colores, recipientes, precios, presets
│   ├── data/products.ts        Catálogo (precio = recipiente + figuras)
│   ├── data/journal.ts         Artículos del diario
│   ├── data/presets.ts         Relación producto → preset del diseñador
│   ├── lib/pattern.ts          Codificar/decodificar patrones en la URL
│   ├── lib/orders.ts           Pedidos en el navegador y mensaje de WhatsApp
│   ├── lib/analytics.ts        GA4, GTM, Meta Pixel, Consent Mode, eventos
│   ├── lib/whatsapp.ts         Enlaces wa.me y avisos
│   ├── components/             Header, Footer, CandleScene, FigureSvg, AdSlot, etc.
│   ├── pages/                  Home, Shop, Builder, Pattern, Checkout, PaymentResult…
│   ├── context/StoreContext.tsx Carrito persistente
│   └── styles.css              Sistema visual completo y responsive
├── api/
│   ├── _lib/core.ts            Validación de precios, firma MP, notificaciones
│   ├── mp/preference.ts        Crear orden de pago (Orders API)
│   ├── mp/status.ts            Consultar pago
│   ├── mp/webhook.ts           Notificaciones de Mercado Pago
│   ├── orders.ts               Registro/reenvío de pedidos
│   └── health.ts               Diagnóstico de integraciones
├── tests/e2e.spec.ts           Pruebas Playwright
├── scripts/test-api.mjs        Pruebas de las funciones /api con fetch simulado
├── .github/workflows/deploy-pages.yml  Publicación automática en GitHub Pages
├── .env.example                Plantilla de variables
├── README.md                   Resumen
└── INSTRUCCIONES.md            Este documento
```

---

## 3. Probar y editar en tu computador

Requisitos: Node.js 20 o superior (probado con Node 22/26) y npm.

```bash
cd /home/PeridoritoSci726/Descargas/modern-cv/maison-dao
npm install
cp .env.example .env.local     # edita .env.local con tus datos
npm run dev                    # http://localhost:5173
```

Otros comandos útiles:

```bash
npm run build        # verifica TypeScript y genera dist/
npm run preview      # sirve dist/ en http://localhost:4173
npm run typecheck    # solo TypeScript
npm run test:api     # 8 pruebas de API (sin tocar tu cuenta real)
npx playwright install chromium   # solo la primera vez
npm run test:e2e     # 5 pruebas de navegador
```

Notas:

- `npm run dev` no ejecuta las funciones `/api`. En desarrollo, al pulsar “Pagar con Mercado Pago” el sistema intenta crear la orden de pago, recibe error y **cae automáticamente al flujo de WhatsApp** (mostrando el aviso correspondiente en modo demo). Para probar la API localmente usa `npx vercel dev` (requiere sesión de Vercel) o publica en Vercel.
- Las pruebas automáticas usan datos ficticios (`Cliente Prueba`, `Calle de Prueba 000, Col. Ejemplo, C.P. 00000`, teléfono `+52 00 0000 0000`) y no contienen direcciones ni teléfonos reales.
- La tienda usa `BrowserRouter`; en desarrollo y Vercel las rutas como `/tienda` funcionan directo. En GitHub Pages se generan carpetas estáticas para las rutas públicas y `404.html` para el resto.

---

## 4. Variables de entorno

Copia `.env.example` a `.env.local` para desarrollo. En Vercel se cargan en **Project → Settings → Environment Variables** (marca Production, Preview y Development según necesites). En GitHub Pages se cargan como **Variables** del repositorio (sección 5.3).

> Las variables `VITE_*` son **públicas**: quedan dentro del JavaScript del sitio. Nunca pongas tokens secretos ahí. Las variables sin `VITE_` solo las lee el servidor (Vercel) y deben vivir como variables de entorno secretas.

### 4.1 Públicas (frontend)

| Variable | Ejemplo | Para qué sirve |
|---|---|---|
| `VITE_SITE_URL` | `https://www.tudominio.mx` | URL canónica, sitemap, `og:image`, enlaces de patrón. Sin barra final. |
| `VITE_DEMO_MODE` | `false` | `true` (o vacío) muestra “Vista demo” y el aviso del checkout. Ponlo en `false` al abrir al público. |
| `VITE_WHATSAPP_NUMBER` | `525500000000` | Número de WhatsApp Business de México, solo dígitos: 52 + 10 dígitos. El valor de ejemplo `525500000000` se considera “no configurado”. |
| `VITE_CONTACT_EMAIL` | `hola@tudominio.mx` | Correo visible en el footer y políticas. |
| `VITE_INSTAGRAM_URL` | `https://instagram.com/tucuenta` | Si está vacío, no aparece el botón de Instagram. |
| `VITE_CURRENCY` | `MXN` | Moneda mostrada (pesos mexicanos). |
| `VITE_LOCALE` | `es-MX` | Formato de números y fechas. |
| `VITE_SHIPPING_COST` | `149` | Costo de despacho en MXN. |
| `VITE_FREE_SHIPPING_THRESHOLD` | `1299` | Monto (MXN) desde el cual el despacho es gratis. |
| `VITE_MP_ENABLED` | `true` | `false` oculta el intento de Mercado Pago y usa solo WhatsApp (útil si prefieres enviar un link de pago manual). |
| `VITE_API_BASE_URL` | `https://api.tudominio.mx` | Solo si el frontend vive en un dominio distinto al backend (ej. GitHub Pages + Vercel). Vacío = mismo dominio. |
| `VITE_GA4_ID` | `G-XXXXXXXXXX` | Google Analytics 4. |
| `VITE_GTM_ID` | `GTM-XXXXXXX` | Google Tag Manager (opcional). |
| `VITE_META_PIXEL_ID` | `123456789012345` | Meta Pixel (opcional). |
| `VITE_ADSENSE_CLIENT` | `ca-pub-1234567890123456` | ID de editor de AdSense. Activa `ads.txt` y el metadato de verificación. |
| `VITE_ADSENSE_SLOT_HOME` | `1234567890` | Bloque de anuncio para la portada. |
| `VITE_ADSENSE_SLOT_SHOP` | `1234567890` | Bloque para la colección. |
| `VITE_ADSENSE_SLOT_ARTICLE` | `1234567890` | Bloque para los artículos del diario. |
| `VITE_ADS_PREVIEW` | `false` | `true` muestra marcadores de anuncios en cualquier entorno (útil para revisar diseño). En desarrollo ya se muestran automáticamente. |

### 4.2 Secretas (solo servidor / Vercel)

| Variable | Ejemplo | Para qué sirve |
|---|---|---|
| `MP_ACCESS_TOKEN` | `APP_USR-...` | Access Token de producción de Mercado Pago. Sin esto, `/api/mp/preference` responde `503 mp_not_configured` y el checkout pasa a WhatsApp. |
| `MP_WEBHOOK_SECRET` | (cadena de Mercado Pago) | Firma secreta para validar el webhook. Sin esto el webhook responde `503 webhook_secret_not_configured`. |
| `PUBLIC_SITE_URL` | `https://www.tudominio.mx` | URL que Mercado Pago usa para `back_urls` y `notification_url`. Si está vacía se usa `VITE_SITE_URL` o el dominio de la petición. |
| `ORDER_WEBHOOK_URL` | `https://hook.make.com/...` | Opcional. Recibe JSON de pedidos y pagos (`order.created`, `payment.updated`, `payment.approved`). Muy recomendado para respaldo/hoja de cálculo. |
| `WHATSAPP_TOKEN` | token de Meta | Opcional. Token de WhatsApp Cloud API para avisarte de pedidos/pagos. |
| `WHATSAPP_PHONE_NUMBER_ID` | `1234567890` | Opcional. ID del número emisor en WhatsApp Cloud API. |
| `WHATSAPP_OWNER_NUMBER` | `525500000000` | Opcional. Tu número (dueño del taller) que recibe el aviso. |
| `CURRENCY` | `MXN` | Moneda que usa el servidor al crear el pago (por defecto toma `VITE_CURRENCY`). |
| `SHIPPING_COST` | `149` | Costo de envío en el servidor (por defecto toma `VITE_SHIPPING_COST`). |
| `FREE_SHIPPING_THRESHOLD` | `1299` | Umbral de envío gratis en el servidor (por defecto toma `VITE_FREE_SHIPPING_THRESHOLD`). |

**Regla de oro:** cada vez que cambies una variable en Vercel o GitHub debes **volver a desplegar** (en Vercel: Deployments → ⋯ → Redeploy; en GitHub: push o Actions → Run workflow). Los cambios de `.env` no aplican solos.

---

## 5. Publicar en línea

### 5.1 Vercel (frontend + pagos + webhooks) — ya publicado

Vercel sirve el sitio y ejecuta automáticamente las funciones de `api/` en el mismo dominio. El proyecto ya está creado, enlazado a esta carpeta (`.vercel/project.json`) y publicado en producción:

- **URL de producción:** https://maison-dao.vercel.app/
- **Proyecto Vercel:** `fernandezangjesus2908/maison-dao`
- **Variables ya cargadas:** `VITE_SITE_URL=https://maison-dao.vercel.app`, `PUBLIC_SITE_URL=https://maison-dao.vercel.app`, `VITE_DEMO_MODE=true`.
- **Diagnóstico:** `https://maison-dao.vercel.app/api/health` responde `{"ok":true,...,"integraciones": todas en false}` porque aún no hay credenciales de pago/notificación. Las rutas `/api/*` ya funcionan (por ejemplo `/api/mp/preference` responde `503 mp_not_configured` a propósito hasta cargar el token).

**Para activar pagos, WhatsApp y analítica:**

1. Entra a https://vercel.com/fernandezangjesus2908/maison-dao → **Settings → Environment Variables**.
2. Agrega las variables de la sección 4 que necesites (como mínimo `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `VITE_WHATSAPP_NUMBER`; luego `VITE_DEMO_MODE=false`, `VITE_GA4_ID`, `VITE_ADSENSE_CLIENT`, etc.). Marca **Production** (y **Preview** si quieres probar antes).
3. Ve a **Deployments → ⋯ → Redeploy** (o ejecuta `npx vercel --prod` desde la carpeta del proyecto) para que las variables `VITE_*` se incrusten en el build.
4. Verifica `https://maison-dao.vercel.app/api/health`: las integraciones configuradas deben aparecer en `true`.
5. Prueba una compra real pequeña (o con usuarios de prueba de Mercado Pago) antes de difundir la tienda.

**Desde la terminal (alternativa):**

```bash
cd /home/PeridoritoSci726/Descargas/modern-cv/maison-dao
npx vercel login          # ya hecho en este equipo
npx vercel link --project maison-dao
# Cargar variables (repite para cada una; elige Production, Preview y Development)
npx vercel env add MP_ACCESS_TOKEN production
npx vercel env add MP_ACCESS_TOKEN preview
npx vercel env add MP_WEBHOOK_SECRET production
npx vercel env add VITE_WHATSAPP_NUMBER production
npx vercel env add VITE_DEMO_MODE production      # valor: false cuando ya tengas lo esencial
npx vercel env add VITE_GA4_ID production
npx vercel env add VITE_ADSENSE_CLIENT production
# ... el resto de variables de la sección 4
npx vercel --prod
```

**Notas útiles de Vercel:**

- **Auto-deploy con GitHub:** el repositorio aún no está conectado a la GitHub App de Vercel (`vercel git connect` pidió instalar primero la integración). Para que cada push a `main` redeploye solo, entra a https://github.com/apps/vercel, instala la app para tu cuenta y selecciona el repositorio `fernandezangjesus2908.github.io`; luego ejecuta `npx vercel git connect https://github.com/fernandezangjesus2908/fernandezangjesus2908.github.io.git` o conéctalo desde el panel de Vercel. Mientras tanto, publica con `npx vercel --prod` después de cada cambio.
- Los dominios de preview también ejecutan las funciones, pero para Mercado Pago usa siempre el dominio de producción (las `back_urls` deben ser estables y HTTPS).
- Si quieres probar antes de vender, usa las credenciales de prueba de Mercado Pago y usuarios de prueba (sección 6.5), nunca tarjetas reales en pruebas.
- Si prefieres empezar de cero con otro proyecto, basta importar el repositorio desde https://vercel.com/new con Framework **Vite**, Build Command `npm run build` y Output Directory `dist`.

### 5.2 Espejo estático: GitHub Pages (vista demo)

La URL https://fernandezangjesus2908.github.io/ también está activa y se actualiza sola con cada push a `main` mediante `.github/workflows/deploy-pages.yml` (acción **Publicar en GitHub Pages**). Es útil como respaldo gratuito o si algún día separas el frontend (GitHub Pages) del backend (Vercel) usando `VITE_API_BASE_URL`.

- **Ventaja:** es gratuita y sirve para revisar diseño, catálogo y diseñador.
- **Limitación:** GitHub Pages solo sirve archivos estáticos; **no ejecuta `/api`**. Por eso, en esta vista:
  - Mercado Pago no puede crear pagos reales; el checkout cae al flujo de WhatsApp.
  - El estado de pago no puede verificarse en servidor.
  - No hay webhooks ni notificaciones automáticas.
- En esta vista la tienda corre con `VITE_DEMO_MODE=true`, así que verás la franja **Vista demo** y los avisos correspondientes.
- Las rutas principales (`/tienda`, `/diseno`, `/diario`, `/diario/...`, `/politicas`, `/patron`, `/checkout`, `/pago/exito`, `/pago/pendiente`, `/pago/error`) tienen su propio `index.html` generado en el build (GitHub Pages redirige `/tienda` → `/tienda/` y mantiene la consulta, por ejemplo `/patron/?d=...`). Las rutas dinámicas como `/pedido/MD-...` usan `404.html` como respaldo de SPA. Para producción y SEO serio, usa Vercel.
- Si quieres usar GitHub Pages con pagos, publica el backend en Vercel y define en GitHub la variable `VITE_API_BASE_URL` con la URL de tu proyecto Vercel. Las funciones ya envían cabeceras CORS (`Access-Control-Allow-Origin: *`) para permitirlo.

**Configurar variables en GitHub Pages:**

1. Repositorio → **Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**.
2. Crea las variables `VITE_*` que necesites (mismos nombres que la sección 4.1). `VITE_SITE_URL` por defecto es `https://fernandezangjesus2908.github.io`.
3. Ve a **Actions → Publicar en GitHub Pages → Run workflow** (o haz push) para recompilar.

### 5.3 Dominio propio (opcional pero recomendado para vender)

1. Compra un dominio (ej. `maisondao.mx`) en un registrador autorizado (Namecheap, GoDaddy, Cloudflare, Squarespace o tu proveedor local).
2. En Vercel: **Project → Settings → Domains → Add** y escribe tu dominio. Vercel te indica los registros DNS exactos:
   - Dominio raíz (`maisondao.mx`): registro `A` a `76.76.21.21` (verifica el valor que muestre Vercel).
   - Subdominio `www`: `CNAME` a `cname.vercel-dns.com`.
3. Agrega también `www.tudominio.mx` y decide cuál será el principal (Vercel redirige el otro).
4. Actualiza en Vercel `VITE_SITE_URL=https://www.tudominio.mx` y `PUBLIC_SITE_URL=https://www.tudominio.mx`; haz Redeploy.
5. Actualiza la URL del webhook en Mercado Pago (`https://www.tudominio.mx/api/mp/webhook`) y, cuando actives AdSense, agrega/verifica el dominio nuevo.
6. Vercel emite el certificado HTTPS automáticamente. Espera la propagación DNS (puede tardar desde minutos hasta 24–48 h).

---

## 6. Conectar Mercado Pago

La integración implementada es **Checkout Pro con la nueva API de Orders** de Mercado Pago (la API de Preferences quedó como legacy y será descontinuada). La persona paga en el entorno seguro de Mercado Pago (tarjetas de crédito/débito y meses sin intereses según disponibilidad) y vuelve a tu sitio. Los datos de tarjeta nunca pasan por tu servidor.

### 6.1 Cómo funciona el flujo

1. En `/checkout`, la persona completa sus datos y pulsa **Pagar con Mercado Pago**.
2. El navegador envía el pedido a `POST /api/mp/preference` (en Vercel).
3. El servidor recalcula precios desde el catálogo y el patrón, suma el envío y crea una **Order** en `POST https://api.mercadopago.com/v1/orders` con `MP_ACCESS_TOKEN` y `X-Idempotency-Key` (tipo `online`, procesamiento `manual`, `capture_mode: automatic_async`).
4. Mercado Pago devuelve `checkout_url` (y el `id` de la orden, por ejemplo `ORD01...`); el navegador redirige allí. La tienda guarda ese ID en `md_pending_checkout_v1`.
5. Tras pagar, Mercado Pago vuelve a `/pago/exito`, `/pago/pendiente` o `/pago/error` según `config.online.success_url`, `failure_url` y `pending_url` (cada una lleva `?pedido=MD-...`; Mercado Pago puede añadir `order_id`).
6. La página consulta `GET /api/mp/status?order_id=...` (usa el `order_id` de la URL o el guardado al crear el pago), confirma el estado real de la orden (`processed` + `accredited` = pagado) y marca el pedido como pagado. El evento `purchase` se envía una sola vez.
7. En paralelo, Mercado Pago llama a `POST /api/mp/webhook` con el evento **Order (Mercado Pago)**; el servidor valida la firma, consulta la orden y, si está aprobada, reenvía el aviso a `ORDER_WEBHOOK_URL` y/o a tu WhatsApp Cloud API. El webhook también acepta el evento legacy `payment`.

### 6.2 Crear la aplicación y obtener el Access Token

1. Entra a https://www.mercadopago.com.mx y crea/inicia sesión con tu cuenta de vendedor. Completa la verificación de identidad y datos de negocio que te pida Mercado Pago (RFC, actividad, etc.). Sin cuenta verificada no podrás recibir dinero real.
2. Ve al **Panel de desarrolladores**: https://www.mercadopago.com.mx/developers/panel/app (o “Tus aplicaciones”).
3. Crea una aplicación nueva:
   - Nombre: `Maison Dao Tienda`
   - Solución para integrar: **Checkout Pro**
   - **Tipo de API: `API de Orders`** (la opción recomendada). **No elijas `API de Preferences`**: Mercado Pago muestra ahí el aviso “Esta API será descontinuada pronto”.
   - Acepta la autorización de datos y pulsa **Crear aplicación**.
4. Dentro de la aplicación, entra a **Credenciales de producción**.
   - Copia el **Access Token** (empieza con `APP_USR-...`). No uses la Public Key ni el Access Token de prueba para producción.
   - Si la cuenta es nueva, Mercado Pago puede pedirte primero completar datos fiscales para habilitar producción. Puedes probar mientras tanto con **Credenciales de prueba** y usuarios de prueba (6.5).
5. Guarda el token como variable **secreta** en Vercel:
   - Nombre: `MP_ACCESS_TOKEN`
   - Valor: `APP_USR-...`
   - Entornos: Production (y Preview si quieres probar ahí).
6. Define también `PUBLIC_SITE_URL` y `VITE_SITE_URL` con tu dominio final (ej. `https://www.tudominio.mx`).
7. Haz **Redeploy** en Vercel.

### 6.3 Configurar el webhook y la firma secreta

1. En el panel de tu aplicación de Mercado Pago entra a **Webhooks / Configuración de Webhooks** (o **Notificaciones**).
2. En **URL de notificación** escribe exactamente:
   ```text
   https://TU-DOMINIO/api/mp/webhook
   ```
   (con `https://` y sin barra final; si aún no tienes dominio propio usa tu URL de producción de Vercel).
3. Marca el evento **Order (Mercado Pago)** (topic `order` / `orders_v2`). Es el evento de la API de Orders. Si también quieres compatibilidad con la API antigua, puedes marcar **Pagos** (`payment`); el código soporta ambos.
4. Genera/copia la **firma secreta** que muestra Mercado Pago en esa misma pantalla.
5. En Vercel crea la variable secreta `MP_WEBHOOK_SECRET` con esa firma y haz **Redeploy**.
6. Verifica `https://TU-DOMINIO/api/health`: `mercadoPago` y `mpWebhookSecret` deben aparecer en `true`.

> Sin `MP_WEBHOOK_SECRET`, el webhook responde `503 webhook_secret_not_configured` y no envía avisos. Aun así, la página `/pago/exito` puede verificar el pago directamente con `/api/mp/status?order_id=...` usando el ID de orden guardado al crear el pago. Configura siempre la firma secreta para tener respaldo cuando la persona cierra el navegador antes de volver.

### 6.4 Dónde llega el dinero y cómo retirarlo

- El dinero de cada venta se acredita en tu **saldo de Mercado Pago** (menos la comisión vigente de Mercado Pago; consulta tarifas actuales en tu panel).
- Para transferirlo a tu banco: **Mercado Pago → Tu dinero / Saldo → Transferir a cuenta bancaria**. Debes tener tu CLABE interbancaria (cuenta mexicana a tu nombre en BBVA, Banorte, Santander, HSBC, etc.) vinculada y verificada. La primera transferencia puede pedir validación adicional.
- La comisión, los plazos de liberación y la facturación/CFDI son responsabilidad de tu cuenta de Mercado Pago y del SAT. Esta tienda no emite factura automáticamente; si la necesitas, intégrala con tu sistema de facturación o agrégala manualmente desde el panel de Mercado Pago.

### 6.5 Probar antes de vender (modo de prueba)

1. En el panel de desarrolladores → **Cuentas de prueba**, crea un usuario de prueba *vendedor* y otro *comprador* (si no aparecen, usa “Crear cuenta de prueba”).
2. Usa temporalmente las **credenciales de prueba** (`TEST-...`) como `MP_ACCESS_TOKEN` en un entorno de Preview de Vercel, o prueba en producción con un monto bajo y reembolsando.
3. Inicia sesión en una ventana de incógnito con el usuario **comprador** de prueba; compra en tu sitio y paga con las tarjetas de prueba que Mercado Pago muestra en su documentación (por ejemplo, Mastercard `5031 7557 3453 0604`, CVV `123`, vencimiento futuro, nombre `APRO` para aprobar; `OTHE` para rechazar).
4. Comprueba:
   - Que vuelves a `/pago/exito?pedido=...&order_id=ORD...` y ves “¡Pago aprobado!”.
   - Que `/pedido/MD-...` muestra el pedido como **Pago aprobado**.
   - Si configuraste `ORDER_WEBHOOK_URL`, que llega el evento `payment.approved`.
   - En el panel de Mercado Pago, que el pago aparece aprobado.
5. Vuelve a poner las credenciales de producción y haz Redeploy.

### 6.6 Si no quieres usar la API todavía

Puedes desactivar Mercado Pago en el sitio con `VITE_MP_ENABLED=false`. En ese caso el checkout guarda el pedido y abre WhatsApp con el resumen y el enlace al patrón; tú envías al cliente un link de pago de Mercado Pago creado manualmente desde tu panel. Es más lento, pero sirve para partir sin configurar credenciales.

---

## 7. Conectar WhatsApp Business

### 7.1 Opción recomendada: app WhatsApp Business + enlace `wa.me` (sin programar)

Es la forma más simple y la que usa el sitio para los botones “Pedir por WhatsApp”, “Hablemos por WhatsApp” y el checkout.

1. Instala **WhatsApp Business** (gratis en Android/iOS) en el teléfono del taller o usa WhatsApp Business Platform si ya la tienes.
2. Registra tu número de empresa (puede ser un número mexicano; si ya usas WhatsApp normal en ese número, migra la cuenta a WhatsApp Business).
3. Completa el perfil comercial: nombre **Maison Dao**, descripción, dirección, horario, correo, sitio web y catálogo (opcional).
4. Configura respuestas rápidas y etiquetas útiles: “Pedido nuevo”, “Pago pendiente”, “Para despachar”, “Enviado”, “Personalizado”.
5. Copia tu número en formato internacional, **solo dígitos**: México = `52` + los 10 dígitos de tu número. Ejemplo: `525500000000` (placeholder; usa tu número real).
6. En Vercel agrega/actualiza la variable pública:
   ```text
   VITE_WHATSAPP_NUMBER=525500000000
   ```
7. Haz **Redeploy**. Desde ese momento todos los botones abren una conversación real de WhatsApp con el mensaje ya escrito:
   - Pedido completo con ítems, totales, datos de entrega y enlace a la hoja de patrón.
   - Diseño personalizado con resumen y enlace `/patron?d=...`.
   - Consultas desde header, footer, ficha de producto, políticas y correos de pago.
8. Prueba desde tu propio celular: pulsa “Pedir por WhatsApp” en una ficha y en el diseñador; el mensaje debe llegar a tu WhatsApp Business.

> Mientras `VITE_WHATSAPP_NUMBER` sea `525500000000` (valor de ejemplo) o tenga menos de 10 dígitos, el sitio considera WhatsApp “no configurado”: muestra un aviso con la vista previa del mensaje en vez de abrir un número inválido. Eso es lo que verás hoy en la vista demo.

### 7.2 Opción avanzada: avisos automáticos con WhatsApp Cloud API (Meta)

El servidor puede avisarte automáticamente cuando entra un pedido por WhatsApp o se aprueba un pago. Requiere una cuenta de desarrollador de Meta y la API oficial de WhatsApp Business Platform (tiene costos según conversación; revisa las tarifas de Meta).

1. Crea una app en https://developers.facebook.com/ con el producto **WhatsApp**.
2. Agrega un número de teléfono de WhatsApp Business (puede ser distinto al de la app si quieres) y obtén:
   - **Phone Number ID** → variable `WHATSAPP_PHONE_NUMBER_ID`.
   - **Token de acceso permanente** (recomendado: usuario del sistema con permisos `whatsapp_business_messaging` y `whatsapp_business_management`) → variable `WHATSAPP_TOKEN`.
3. Define `WHATSAPP_OWNER_NUMBER` con tu número personal/taller que recibirá los avisos (solo dígitos, con código de país).
4. En Vercel agrega esas tres variables y haz Redeploy.
5. **Limitación importante de Meta:** la API solo permite enviar mensajes de texto libre dentro de la ventana de atención de 24 horas desde el último mensaje del usuario. Para avisos proactivos fuera de esa ventana se necesita una plantilla aprobada. El código actual envía texto libre; por eso, si apenas estás empezando, la alternativa más confiable es `ORDER_WEBHOOK_URL`.

### 7.3 Alternativa recomendada para respaldo: `ORDER_WEBHOOK_URL`

Configura un webhook en **Make, Zapier, n8n, Google Apps Script, Discord, Telegram o tu propio servidor** y pega la URL en `ORDER_WEBHOOK_URL`. El servidor enviará:

- `order.created`: cada pedido por WhatsApp (y también queda respaldo en hoja de cálculo o correo si lo conectas).
- `payment.updated`: cada cambio de la orden/pago verificado por el webhook de Mercado Pago (evento `order` de Orders API o `payment` legacy).
- `payment.approved`: pago aprobado, con el mensaje de resumen. Incluye tanto `payment` (normalizado) como `order` (datos de la orden de Mercado Pago).

Ejemplo de cuerpo para `payment.approved`:

```json
{
  "event": "payment.approved",
  "sentAt": "2026-12-20T15:04:05.000Z",
  "payment": {
    "id": "ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D",
    "status": "approved",
    "status_detail": "accredited",
    "external_reference": "MD-ABC123",
    "transaction_amount": 1065,
    "currency_id": "MXN",
    "payment_method_id": "master",
    "date_approved": "2026-12-20T15:03:50.000Z",
    "metadata": {
      "order_id": "MD-ABC123",
      "mp_order_id": "ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D",
      "transaction_id": "PAY01..."
    }
  },
  "order": {
    "id": "ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D",
    "status": "processed",
    "status_detail": "accredited",
    "external_reference": "MD-ABC123",
    "total_amount": "1065.00",
    "total_paid_amount": "1065.00",
    "currency": "MXN",
    "payment_method_id": "master"
  },
  "metadata": {
    "order_id": "MD-ABC123",
    "mp_order_id": "ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D",
    "transaction_id": "PAY01..."
  },
  "message": "💰 Nuevo pago aprobado en Maison Dao ..."
}
```

Así tendrás los pedidos fuera del navegador del cliente y podrás gestionarlos en una planilla o CRM.

---

## 8. Activar Google AdSense

El sitio ya tiene la capacidad de mostrar anuncios, pero **no se muestra ningún anuncio real hasta que configures tu cuenta y tus IDs**. Mientras no lo hagas, los espacios simplemente no aparecen en producción (en desarrollo se ve un marcador de ejemplo).

### 8.1 Dónde se muestran los anuncios

| Ubicación | Página | Variable del bloque |
|---|---|---|
| Entre la sección del diseñador y la sección navideña | Portada `/` | `VITE_ADSENSE_SLOT_HOME` |
| Al final de la colección | `/tienda` | `VITE_ADSENSE_SLOT_SHOP` |
| Dentro del cuerpo del artículo | `/diario/:slug` | `VITE_ADSENSE_SLOT_ARTICLE` |

- No hay anuncios en checkout, carrito, confirmación de pedido, resultado de pago ni hoja de patrón. Esto es intencional (mejor experiencia y cumplimiento de políticas).
- Los anuncios **solo se cargan si la persona aceptó la categoría “Publicidad”** en el banner de cookies. Si elige “Solo esenciales”, el bloque no se muestra ni se carga el script de AdSense.
- `Ads.txt` se genera automáticamente en el build cuando defines `VITE_ADSENSE_CLIENT`:
  ```text
  google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
  ```
  Queda disponible en `https://TU-DOMINIO/ads.txt`.
- El metadato `<meta name="google-adsense-account" content="ca-pub-...">` se inyecta en el `<head>` del HTML compilado para verificar la propiedad del sitio.

### 8.2 Pasos para activarlo

1. Publica la tienda en tu dominio final (Vercel + dominio propio; idealmente con HTTPS y contenido real). AdSense no aprueba bien sitios en subdominios genéricos o sin contenido.
2. Entra a https://adsense.google.com y crea tu cuenta con tu cuenta de Google.
3. Añade tu sitio: **Sitios → Añadir sitio** e ingresa tu dominio (ej. `www.tudominio.mx`).
4. En **Formas de verificar**, elige la verificación por **metadato** o **fragmento de código**:
   - Metadato: el sitio ya lo incluye si `VITE_ADSENSE_CLIENT` está configurado en Vercel antes del Redeploy. Espera a que AdSense rastree la página y pulsa “Verificar”.
   - Si AdSense te da un fragmento de script de verificación distinto, puedes pegarlo temporalmente en `index.html` antes de `</head>` y quitarlo cuando la cuenta esté aprobada (el script real de anuncios ya se carga bajo consentimiento).
5. Define en Vercel:
   ```text
   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
   ```
   Haz Redeploy y comprueba que `https://TU-DOMINIO/ads.txt` y el metadato del `<head>` existen.
6. Espera la revisión de Google (puede tardar días o semanas). Mientras tanto no se sirven anuncios aunque el código esté listo. Para que aprueben:
   - Ten las páginas legales y de privacidad publicadas (ya están en `/politicas`).
   - Ten contenido original suficiente (el diario tiene 4 artículos; puedes agregar más).
   - No compres tráfico ni hagas clic en tus propios anuncios.
   - Asegúrate de que el sitio carga bien en móvil y tiene navegación clara.
7. Cuando la cuenta esté aprobada, crea **3 bloques de anuncios** en AdSense:
   - Tipo: *Display* / *Anuncios adaptable* (responsive). Para el artículo puede servir *En artículo*.
   - Copia el **ID de bloque** de cada uno (solo números).
8. En Vercel agrega:
   ```text
   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
   VITE_ADSENSE_SLOT_HOME=1111111111
   VITE_ADSENSE_SLOT_SHOP=2222222222
   VITE_ADSENSE_SLOT_ARTICLE=3333333333
   ```
   Haz Redeploy.
9. Verifica en un navegador sin bloqueador de anuncios: acepta “Aceptar todo” en cookies, entra a la portada y revisa que aparezca el anuncio (o al menos la solicitud a `pagead2.googlesyndication.com` en la pestaña Red). Con “Solo esenciales” no debe aparecer.
10. Configura tus datos de pago y verificación por PIN en AdSense para recibir los ingresos.

### 8.3 Consentimiento y cumplimiento (importante)

- El sitio implementa **Consent Mode v2** de Google: por defecto todas las cookies no esenciales están denegadas; el banner permite aceptar todo, solo esenciales o personalizar (analítica / publicidad / marketing).
- La preferencia se puede cambiar en cualquier momento desde **Footer → Preferencias de cookies** o **Políticas → Abrir preferencias de cookies**.
- Para tráfico del **Espacio Económico Europeo, Reino Unido o Suiza**, Google exige una plataforma de gestión de consentimiento (CMP) certificada por Google (por ejemplo, Funding Choices de AdSense u otra CMP certificada). El banner propio sirve para Chile/Latinoamérica y para aplicar Consent Mode, pero si vas a recibir tráfico europeo relevante, activa una CMP certificada o revisa las políticas vigentes de Google antes de lanzar.
- No modifiques el código para cargar AdSense antes del consentimiento: además de incumplir las políticas, el código actual está diseñado para respetar la decisión de la persona.

### 8.4 Si quieres añadir más bloques

En la página deseada importa y usa el componente:

```tsx
import { AdSlot } from '../components/AdSlot';

<AdSlot placement="home" format="horizontal" />
```

Los placements disponibles hoy son `home`, `shop` y `article` (configurados en `src/config.ts` y `src/components/AdSlot.tsx`). Para crear uno nuevo, agrega su variable en `config.ts`, en `AdSlot.tsx` y en `.env.example` / Vercel. Evita poner anuncios en checkout, pago, confirmación o páginas con poco contenido.

---

## 9. Tracking y analítica

### 9.1 Configurar Google Analytics 4

1. Entra a https://analytics.google.com → **Administrar → Crear propiedad**.
2. Nombre: `Maison Dao`; zona horaria: Ciudad de México; moneda: MXN.
3. Crea una **fuente de datos web** con tu URL (`https://www.tudominio.mx`) y copia el **ID de medición** (`G-XXXXXXXXXX`).
4. En Vercel agrega `VITE_GA4_ID=G-XXXXXXXXXX` y haz Redeploy.
5. El script de GA4 se carga **solo cuando la persona acepta cookies analíticas**. Para probar: abre la página, pulsa “Aceptar todo”, entra a GA4 → **Administrar → Depuración → DebugView** y navega por el sitio (también puedes usar la extensión Google Analytics Debugger o la pestaña Red buscando `google-analytics.com/g/collect`).
6. En GA4 crea las conversiones que te importan (Administrar → Eventos → marcar como conversión):
   - `purchase` (compra pagada)
   - `begin_checkout` (inicio de checkout)
   - `add_to_cart` (agregado al carrito)
   - `whatsapp_click` (clic a WhatsApp)
   - `order_whatsapp` (pedido derivado a WhatsApp)
   - `builder_open` y `share_pattern` (uso del diseñador)

### 9.2 Google Tag Manager (opcional)

Si prefieres gestionar etiquetas desde GTM, define `VITE_GTM_ID=GTM-XXXXXXX`. El contenedor se carga tras el consentimiento de analítica; los eventos se empujan a `window.dataLayer` con el formato `{ event: 'nombre', ...parámetros }`. Puedes crear activadores por esos nombres y etiquetas de GA4 / Google Ads. Si usas GTM, GA4 suele configurarse dentro del contenedor; `VITE_GA4_ID` y `VITE_GTM_ID` pueden convivir sin problema (GA4 se inicializa con `send_page_view: false` y los page_view los envía la app).

### 9.3 Meta Pixel (opcional)

1. Crea el píxel en https://business.facebook.com/events_manager y copia el ID numérico.
2. En Vercel define `VITE_META_PIXEL_ID=...` y haz Redeploy.
3. El píxel solo se carga si la persona acepta **Marketing**. Eventos estándar mapeados automáticamente:
   - `view_item` / `view_item_list` → `ViewContent`
   - `add_to_cart` → `AddToCart`
   - `begin_checkout` → `InitiateCheckout`
   - `add_payment_info` → `AddPaymentInfo`
   - `purchase` → `Purchase`
   - `whatsapp_click` → `Contact`
   - `page_view` → `PageView` en cada cambio de ruta.
4. `order_whatsapp` y los eventos del diseñador quedan en `dataLayer`/GA4, pero no se envían como eventos estándar de Meta.

### 9.4 Eventos disponibles

| Evento | Cuándo se dispara | Parámetros principales |
|---|---|---|
| `page_view` | Cada cambio de ruta | `page_path`, `page_location`, `page_title` |
| `view_item_list` | Portada y cambios de filtro en la colección | `item_list_id`, `item_list_name`, `items` |
| `view_item` | Abrir la ficha rápida de un producto | `currency`, `value`, `items` |
| `add_to_cart` | Agregar producto o diseño personalizado | `currency`, `value`, `items`, `location` |
| `begin_checkout` | Pulsar “Ir a pagar” o entrar al checkout | `value`, `currency`, `items`, `num_items`, `location` |
| `add_payment_info` | Pulsar “Pagar con Mercado Pago” con datos válidos | `value`, `currency`, `items`, `payment_type` |
| `purchase` | Pago verificado como aprobado (una sola vez por pedido) | `transaction_id`, `value`, `currency`, `shipping`, `items`, `num_items`, `payment_method`, `attribution_source` |
| `whatsapp_click` | Clic en cualquier botón de WhatsApp | `location`, `value`/`currency` cuando aplica, `order_id`/`item_id` |
| `order_whatsapp` | Pedido finalizado por WhatsApp (incluye fallback de MP) | `value`, `currency`, `items`, `order_id` |
| `share_pattern` | Copiar enlace del diseño | `method`, `container`, `figures_count` |
| `location_prefill` | Pulsar “Usar mi ubicación” en el checkout | `method` (`gps`), `success`, `country` o `reason` (`outside_mx`, `geocode_failed`, `unavailable`). **Nunca incluye coordenadas ni dirección.** |
| `builder_open` | Abrir el diseñador | `source` (`link`, `preset`, `draft`, `default`), `container`, `figures_count` |
| `builder_figure_add` | Agregar figura | `figure_type`, `figure_color`, `container`, `placement` (`drag`/`auto`) |
| `builder_figure_move` | Soltar una figura movida | `figure_type`, `container` |
| `builder_figure_recolor` | Cambiar color de una figura seleccionada | `figure_type`, `figure_color` |
| `builder_figure_duplicate` | Duplicar figura | `figure_type` |
| `builder_container_change` | Cambiar recipiente | `container` |
| `builder_preset_apply` | Aplicar una inspiración | `preset` |
| `builder_clear` | Vaciar el lienzo | `container` |

**Compra única:** `purchase` se guarda en `localStorage` bajo `md_purchase_tracked_<pedido>` para no contarse dos veces si la persona recarga `/pago/exito`. Si quieres volver a probar el evento, borra esa clave en el navegador o usa una ventana de incognito.

### 9.5 Atribución de campañas

- Al entrar con parámetros `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `gclid` o `fbclid`, se guardan en `localStorage` (`md_attribution_v1`) junto con la página de aterrizaje, el referidor y la fecha de primera visita.
- Esa atribución viaja en el pedido guardado, en el mensaje de WhatsApp y en el payload de `POST /api/orders` / `ORDER_WEBHOOK_URL`, para que puedas cruzarla en tu hoja de cálculo, CRM o automatización.
- Para Google Ads: vinculación GA4 ↔ Google Ads e importar `purchase`, `begin_checkout` y `order_whatsapp` como conversiones. Para campañas con `gclid` y tráfico europeo, revisa también el consentimiento de publicidad.

### 9.6 Herramientas de diagnóstico

- `https://TU-DOMINIO/api/health` → integraciones activas en el servidor.
- `localStorage`: `md_cart_v1` (carrito), `md_orders_v1` (pedidos), `md_consent_v1` (consentimiento), `md_attribution_v1` (campaña), `md_pending_checkout_v1`, `md_builder_draft_v1`.
- `window.dataLayer` en la consola del navegador → eventos empujados (incluso antes del consentimiento, para GTM).
- GA4 DebugView, Tag Assistant (tagassistant.google.com) y Meta Pixel Helper.

---

## 10. Cómo funciona el diseñador y el patrón del taller

### 10.1 Para la persona que compra (`/diseno`)

1. Elige recipiente (Redondo, Ovalado o Cuadrado). Cada uno tiene precio y capacidad en “espacios”.
2. Elige color (8 tonos). El color activo se usa en las figuras nuevas; si una figura está seleccionada, el color se aplica a ella.
3. Agrega figuras:
   - **Arrastrar**: mantén presionada una tarjeta de la paleta y suéltala dentro del recipiente. Se coloca donde la sueltes (siempre dentro de la cera).
   - **Tocar**: un toque agrega la figura en el primer hueco libre.
4. Mueve una figura ya colocada arrastrándola dentro del vaso. Al seleccionarla aparece una barra con: girar izquierda/derecha ±15°, traer al frente, duplicar y eliminar. También funciona con teclado (flechas, `R`, `[` `]`, `Supr`).
5. El medidor “Espacio utilizado” impide superar la capacidad del recipiente y avisa con un modal si intentas agregar una figura que no cabe o cambiar a un recipiente más pequeño.
6. Los botones de inspiración cargan los 6 arreglos de la colección como punto de partida editable (Ramo Mandarina, Dúo de Rosas, Trío de Copos, Peonía Coral, Rosa Latte y Nacimiento Belén).
7. El diseño se guarda solo en el navegador y la URL se actualiza a `/diseno?d=<código>`. Se puede copiar el enlace con **Copiar enlace del diseño**; ese enlace abre la hoja de taller (`/patron?d=...`), que tiene un botón **Editar este diseño** para volver al diseñador.
8. **Agregar a la bolsa** guarda el diseño como ítem de carrito con su código y resumen. **Pedir este diseño por WhatsApp** abre WhatsApp con el resumen, total y enlace al patrón.

### 10.2 Para el taller (`/patron?d=CODIGO&pedido=MD-...`)

- Muestra la vista del arreglo a tamaño grande, el recipiente, las piezas agrupadas por tipo/color con su precio referencial, el orden de montaje pieza por pieza (de atrás hacia adelante, con zona, rotación y coordenadas) y un checklist antes de entregar.
- El botón **Imprimir patrón** abre la impresión del navegador con estilos especiales (oculta menús, footer y botones). Sirve para imprimir o guardar como PDF.
- Al agregar un diseño al carrito o generar un pedido por WhatsApp, el mensaje incluye el enlace al patrón con el número de pedido; desde `/pedido/:id` también aparece el enlace **Ver hoja de taller de este diseño**.
- El código del patrón contiene solo recipiente, tipo/color/posición/rotación de las figuras (sin datos personales). Es público para quien tenga el enlace, pero no revela información sensible.
- El servidor valida el patrón al crear la orden de pago: si el código está corrupto, no tiene figuras o supera la capacidad del recipiente, rechaza la orden con error 400.
- **Importante:** el código no es una firma criptográfica; un usuario técnicamente podría alterar colores/posiciones dentro de la capacidad permitida. Los **precios siempre se recalculan en el servidor** desde el catálogo, así que no se puede manipular el monto pagado.

### 10.3 Presets y catálogo

Cada producto del catálogo usa la misma definición de recipiente + figuras que los presets del diseñador. Si cambias un precio en `figures.ts`, se actualizan automáticamente el catálogo, el diseñador, la hoja de taller y el servidor.

---

## 11. Cambiar productos, precios, fotos y textos

### 11.1 Figuras, colores, recipientes y presets — `src/data/figures.ts`

- `COLORS`: id, nombre y hex de cada color. Si agregas un color nuevo, agrégalo también al tipo `ColorId`.
- `FIGURES`: id, nombre, precio, espacios que ocupa, ancho relativo en el lienzo, descripción y color por defecto. Para una figura nueva necesitas además dibujarla en `src/components/FigureSvg.tsx` y agregarla al tipo `FigureTypeId`.
- `CONTAINERS`: nombre, precio, capacidad, dimensiones y descripción.
- `CONTAINER_BOUNDS`: zona de la cera donde se pueden mover las figuras.
- `BUILDER_PRESETS`: composiciones de inspiración. El id `nacimiento` es el que usa el producto Nacimiento Belén; no lo cambies sin actualizar `src/data/presets.ts`.

### 11.2 Catálogo — `src/data/products.ts`

- Cada producto tiene `id`, `name`, `category` (`flores` o `navidad`), `badge`, `featured`, `shortDescription`, `description`, `details`, `image`, `gallery` y `visual` (recipiente + figuras).
- El precio y el tamaño se calculan automáticamente desde `visual`; no se escriben a mano.
- `featured: true` hace que aparezca en “Los favoritos de la casa” de la portada.
- `src/data/presets.ts` relaciona cada producto con su preset para el botón “Personalizar colores”.

### 11.3 Fotos — `public/fotos/`

- Las fotos actuales son tus fotos reales recortadas y convertidas a WebP (~900×900 px). Los nombres usados son:
  `ramo-mandarina.webp`, `duo-rosas.webp`, `peonia-coral.webp`, `rosa-latte.webp`, `trio-copos.webp`, `nacimiento-belen.webp`, `nacimiento-belen-2.webp`, `taller.webp`, `hero-peonia.webp` (esta última 960×1200).
- Para reemplazar una foto, sobrescribe el archivo con el mismo nombre o actualiza `image`/`gallery` en `products.ts`. Usa formato WebP o JPG liviano (idealmente < 150 KB por foto) para no perder velocidad.
- Si agregas una foto nueva, guárdala en `public/fotos/` y referénciala como `/fotos/nombre.webp`.

### 11.4 Textos legales, FAQ y diario

- Políticas, envíos, cuidados, cambios, privacidad, términos y FAQ: `src/pages/Policies.tsx`.
- Artículos del diario: `src/data/journal.ts` (slug, título, extracto, categoría, fecha, tiempo de lectura, portada y secciones).
- Envío y umbral de envío gratis: variables `VITE_SHIPPING_COST` / `VITE_FREE_SHIPPING_THRESHOLD` (y `SHIPPING_COST` / `FREE_SHIPPING_THRESHOLD` en el servidor si quieres sobreescribirlos).
- Marca, correo e Instagram: `src/config.ts` y `.env`. El nombre “Maison Dao” proviene de las etiquetas de tus fotos; si tu marca comercial final es otra, hay textos repartidos en las páginas y en `index.html` que conviene reemplazar de forma global (avísame si quieres que lo haga).

### 11.5 Después de cualquier cambio

```bash
npm run build
npm run test:api
npx playwright install chromium   # solo si nunca lo instalaste
npm run test:e2e
git add -A && git commit -m "describe tu cambio" && git push
```

Si el proyecto está importado en Vercel, el push redeploya solo; si usas GitHub Pages, el workflow también se dispara con el push.

---

## 12. Checklist antes de abrir al público

- [ ] La tienda está publicada en **Vercel** (no solo en GitHub Pages) y `https://TU-DOMINIO/api/health` responde `ok: true`.
- [ ] `VITE_SITE_URL` y `PUBLIC_SITE_URL` tienen el dominio final con `https://` y sin barra final.
- [ ] `VITE_DEMO_MODE=false` en Vercel y ya no aparece la franja “Vista demo”.
- [ ] `VITE_WHATSAPP_NUMBER` tiene tu número real y probaste los botones desde un celular.
- [ ] `MP_ACCESS_TOKEN` es de **producción** y probaste una compra real (o de usuario de prueba) de punta a punta.
- [ ] `MP_WEBHOOK_SECRET` está configurado y el webhook de Mercado Pago apunta a `https://TU-DOMINIO/api/mp/webhook` con el evento **Order (Mercado Pago)** (y `Pagos` si usas la API legacy).
- [ ] `ORDER_WEBHOOK_URL` (Make/Zapier/Sheets/n8n) está configurado y llegan los eventos `order.created` y `payment.approved`.
- [ ] `VITE_GA4_ID` está activo; aceptaste cookies y ves tu visita y los eventos en GA4 DebugView.
- [ ] Marcaste tus conversiones en GA4 (`purchase`, `begin_checkout`, `order_whatsapp`, `whatsapp_click`).
- [ ] `VITE_ADSENSE_CLIENT` y los slots están configurados **solo si AdSense ya aprobó el sitio**; `ads.txt` responde con tu `pub-...`.
- [ ] Activaste una CMP certificada si esperas tráfico de la Unión Europea/Reino Unido/Suiza.
- [ ] Revisaste precios, costo de envío, umbral de envío gratis, correo, Instagram y textos de políticas.
- [ ] Probaste en un celular real: menú, catálogo, ficha, diseñador (arrastrar y tocar), carrito, checkout y WhatsApp.
- [ ] Confirmaste que las fotos se ven bien y que el Nacimiento aparece siempre como Nacimiento Belén (no como “piña”).
- [ ] Tienes claras tus obligaciones tributarias (boleta/factura) y de despacho; la web no emite documentos tributarios automáticamente.

---

## 13. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| El checkout muestra “Mercado Pago aún no está conectado” y salta a WhatsApp | Falta `MP_ACCESS_TOKEN` en el servidor, estás en GitHub Pages (sin `/api`) o no redeployaste. | Publica en Vercel, agrega `MP_ACCESS_TOKEN` y haz Redeploy. Revisa `/api/health`. |
| Mercado Pago responde `invalid_signature` (401) en el webhook | `MP_WEBHOOK_SECRET` no coincide con la firma secreta del panel de Mercado Pago, o la URL configurada no es la correcta. | Copia de nuevo la firma secreta desde Webhooks, actualiza `MP_WEBHOOK_SECRET`, verifica la URL exacta `https://TU-DOMINIO/api/mp/webhook` y redeploya. |
| El webhook responde `503 webhook_secret_not_configured` | Falta `MP_WEBHOOK_SECRET`. | Agrégalo en Vercel y redeploya. |
| El pago se aprueba pero el pedido sigue “pendiente” | La página de éxito no pudo consultar `/api/mp/status` (sin backend o error de red) o no tenía el `order_id` ni el ID guardado en `md_pending_checkout_v1`. | Usa Vercel, configura `PUBLIC_SITE_URL` y verifica `https://TU-DOMINIO/api/health`. El webhook (evento **Order**) y el panel de Mercado Pago siguen siendo el respaldo. |
| Los botones de WhatsApp muestran un aviso con el mensaje en vez de abrir WhatsApp | `VITE_WHATSAPP_NUMBER` sigue en `525500000000` o no tiene formato internacional de solo dígitos. | Define tu número real (ej. `525512345678` con tus propios dígitos) y redeploya. |
| Los anuncios no aparecen | Falta `VITE_ADSENSE_CLIENT`, el sitio no fue aprobado, la persona no aceptó cookies publicitarias o estás en desarrollo. | Revisa la sección 8, acepta “Aceptar todo” en el banner y comprueba la pestaña Red. Para ver marcadores en desarrollo usa `VITE_ADS_PREVIEW=true`. |
| `ads.txt` da 404 | `VITE_ADSENSE_CLIENT` está vacío al compilar. | Agrégalo en Vercel y redeploya; el archivo se genera en el build. |
| Los eventos no llegan a GA4 | La persona no aceptó cookies analíticas, falta `VITE_GA4_ID` o el bloqueador de anuncios impide la carga. | Prueba aceptando “Aceptar todo” en una ventana limpia; revisa Red (`googletagmanager.com`) y DebugView. |
| Cambié una variable y no veo el cambio | Los sitios estáticos se compilan; las variables `VITE_*` se incrustan en el build. | Vuelve a desplegar (Redeploy en Vercel o Run workflow en GitHub Actions). |
| En GitHub Pages una ruta interna da error o 404 | GitHub Pages no tiene servidor; las rutas no listadas (como `/pedido/MD-...`) usan `404.html`, que igual renderiza la app pero responde con código 404. | Usa Vercel para producción. Las rutas principales ya tienen `index.html` propio; si agregas una ruta pública nueva, añádela a `STATIC_ROUTES` (va al sitemap) o a `EXTRA_STATIC_PATHS` (sin sitemap) en `vite.config.ts`. |
| El diseñador no responde igual en mi teléfono | Al arrastrar desde la paleta, el navegador puede interpretar el gesto como scroll si el toque se mueve muy poco. | Toca la figura para agregarla automáticamente; para arrastrar, mantén presionado y mueve con decisión. El área de cada figura tiene `touch-action: none` para permitir el arrastre. |
| `npm run test:e2e` falla al iniciar el navegador | Falta el navegador de Playwright. | Ejecuta `npx playwright install chromium` y reintenta. |
| `403` o error de CORS al usar GitHub Pages + Vercel | `VITE_API_BASE_URL` mal escrito o el backend no está desplegado. | Usa la URL base de Vercel sin `/` final (ej. `https://maison-dao.vercel.app`) y verifica `/api/health` en ese dominio. |

---

## 14. Seguridad y privacidad

- **Secretos:** `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `ORDER_WEBHOOK_URL`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` y `WHATSAPP_OWNER_NUMBER` nunca deben ir en `VITE_*`, en el repositorio ni en capturas de pantalla. Si un token se filtra, rótalo de inmediato en Mercado Pago / Meta y actualiza Vercel.
- **Precios:** siempre se recalculan en el servidor a partir de IDs de producto y del código de patrón; el servidor también valida cantidades (1–20 por ítem, máx. 40 unidades) y capacidad del recipiente.
- **Webhook:** se valida la firma HMAC SHA-256 de Mercado Pago con comparación en tiempo constante antes de consultar el pago.
- **Pago:** los datos de tarjeta se ingresan en Mercado Pago; la tienda nunca los ve ni almacena.
- **Consentimiento:** todo lo no esencial (analítica, publicidad, marketing) está denegado por defecto; el script correspondiente solo se carga tras la aceptación. La preferencia se guarda en `localStorage` (`md_consent_v1`), no en cookies de terceros.
- **Datos personales:** los pedidos por WhatsApp se guardan en el `localStorage` del cliente y se envían por WhatsApp/webhook; el pago va a Mercado Pago. No hay base de datos propia. Si más adelante quieres panel de administración, clientes o facturación automática, se puede agregar Supabase/Firebase/Airtable como backend.
- **Dirección y geolocalización:** la dirección completa solo viaja en el pedido (Mercado Pago, WhatsApp y webhook del taller) y nunca se incluye en eventos de analítica ni en Meta Pixel. El botón **Usar mi ubicación** es 100 % opcional: requiere permiso explícito del navegador, redondea las coordenadas a 3 decimales antes de consultar el reverse geocoding (BigDataCloud) y no almacena la ubicación. Si la persona rechaza el permiso, completa su estado y municipio a mano. En pruebas y documentación se usan datos ficticios; no hay direcciones ni teléfonos reales en el repositorio.
- **Enlaces de patrón:** contienen solo información del diseño, no datos personales. Cualquiera con el enlace puede ver la hoja de taller; no publiques enlaces con `pedido=` en redes sociales.
- **Dependencias:** mantén `npm audit` y actualizaciones al día antes de grandes lanzamientos.

---

## 15. Qué necesito de ti para terminar de activar la tienda

La publicación base **ya está hecha en Vercel** (https://maison-dao.vercel.app/) con el backend `/api` operativo y en modo demo. Lo único que falta son tus credenciales y datos reales:

- Número de WhatsApp Business de México en formato internacional (`52XXXXXXXXXX`).
- Access Token de producción de Mercado Pago (`APP_USR-...`).
- Firma secreta del webhook de Mercado Pago (después de crear el webhook en su panel).
- Correo de contacto e Instagram (opcionales).
- ID de GA4 (`G-...`), ID de Meta Pixel (opcional).
- ID de editor de AdSense (`ca-pub-...`) y los 3 IDs de bloques cuando AdSense apruebe el sitio.
- Dominio propio si decides comprarlo.

Puedes hacerlo tú siguiendo las secciones 5.1, 6, 7, 8 y 9 (20–30 minutos), o pedirme que lo hagamos juntos: carga los valores en **Vercel → Settings → Environment Variables** o escríbelos en `maison-dao/.env.local` (ese archivo está en `.gitignore` y nunca se sube a GitHub; no los pegues en el chat). Después yo ejecuto `npx vercel --prod`, verifico `/api/health` y pruebo el flujo completo.

Con eso, la tienda queda cobrando en línea, avisándote por WhatsApp/webhook y midiendo cada paso del embudo.

---

*Última actualización: 20 de diciembre de 2026. Documento vivo: ajústalo cuando cambies dominio, precios o integraciones.*
