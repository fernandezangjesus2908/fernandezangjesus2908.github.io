# Maison Dao · L'art de la bougie

Tienda online de velas artesanales con **diseñador interactivo de patrones**: las personas arrastran figuras (peonías, rosas, rosas mini, ositos, copos de nieve y el Nacimiento Belén), eligen colores y recipiente, y el taller recibe una hoja de armado imprimible para replicar el diseño exacto.

- **Tienda publicada en Vercel (modo demo, backend activo):** https://maison-dao.vercel.app/
- **Espejo estático en GitHub Pages:** https://fernandezangjesus2908.github.io/
- **Repositorio:** https://github.com/fernandezangjesus2908/fernandezangjesus2908.github.io
- **Instrucciones completas:** [INSTRUCCIONES.md](./INSTRUCCIONES.md)

## Lo que incluye

- Catálogo con las 6 piezas reales fotografiadas: Ramo Mandarina, Dúo de Rosas, Peonía Coral, Rosa Latte, Trío de Copos y Nacimiento Belén.
- Diseñador `/diseno`: 6 figuras × 8 colores × 3 recipientes, arrastrar y soltar, giros, duplicar, eliminar, control de capacidad, borrador automático, URL compartible y presets.
- Patrón de armado `/patron?d=...&pedido=...`: hoja de taller imprimible con piezas, colores, posiciones y orden de montaje.
- Carrito, checkout con Mercado Pago (Checkout Pro vía **API de Orders**, la vigente) y alternativa de pedido por WhatsApp.
- API serverless en Vercel (`/api/mp/preference`, `/api/mp/status`, `/api/mp/webhook`, `/api/orders`, `/api/health`) con precios recalculados en el servidor.
- AdSense listo para activar (3 ubicaciones + `ads.txt` automático), consentimiento de cookies con Consent Mode v2, GA4, GTM y Meta Pixel.
- **Pensada para México:** precios en pesos mexicanos (MXN), 32 estados, teléfonos +52, envíos y textos legales mexicanos (LFPC/PROFECO y LFPDPPP).
- Checkout con **geolocalización opcional** (GPS con permiso del navegador) para sugerir estado y municipio; la dirección se trata como dato sensible y no se envía a analítica.
- Diario con 4 artículos, políticas, FAQ, SEO, sitemap, robots y imagen Open Graph.

## Inicio rápido

```bash
npm install
cp .env.example .env.local   # completa tus datos
npm run dev                  # http://localhost:5173
npm run build                # compilación de producción
npm run test:api             # 8 pruebas de la API (precios, webhook, etc.)
npx playwright install chromium
npm run test:e2e             # 5 pruebas de navegador
```

> La tienda ya está publicada en Vercel con sus funciones `/api` operativas, pero corre en **modo demo** porque aún faltan las credenciales reales de WhatsApp, Mercado Pago, AdSense y analítica. Para activar pagos y notificaciones, agrega esas variables en Vercel y haz Redeploy siguiendo [INSTRUCCIONES.md](./INSTRUCCIONES.md).
