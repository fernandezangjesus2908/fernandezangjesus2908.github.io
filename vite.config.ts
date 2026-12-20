import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** Rutas privadas que no van al sitemap pero sí reciben carpeta estática para GitHub Pages. */
const EXTRA_STATIC_PATHS = ['/patron', '/checkout', '/pago/exito', '/pago/pendiente', '/pago/error'];

const STATIC_ROUTES = [
  { path: '/', priority: '1.0' },
  { path: '/tienda', priority: '0.9' },
  { path: '/diseno', priority: '0.9' },
  { path: '/diario', priority: '0.7' },
  { path: '/diario/cuidado-de-velas-artesanales', priority: '0.6' },
  { path: '/diario/ideas-de-regalo-con-velas', priority: '0.6' },
  { path: '/diario/nacimiento-de-cera-navidad', priority: '0.6' },
  { path: '/diario/combinar-colores-de-velas', priority: '0.6' },
  { path: '/politicas', priority: '0.3' },
];

function maisonDaoBuildPlugin(siteUrl: string, adsenseClient: string): Plugin {
  const cleanSite = siteUrl.replace(/\/+$/, '');
  return {
    name: 'maison-dao-build',
    transformIndexHtml(html) {
      const tags: HtmlTagDescriptor[] = [];
      if (adsenseClient) {
        tags.push({
          tag: 'meta',
          attrs: { name: 'google-adsense-account', content: adsenseClient },
          injectTo: 'head',
        });
      }
      return { html: html.replaceAll('__SITE_URL__', cleanSite), tags };
    },
    closeBundle() {
      const dist = path.join(rootDir, 'dist');
      if (!fs.existsSync(dist)) return;
      const today = new Date().toISOString().slice(0, 10);
      const urls = STATIC_ROUTES.map(
        (r) =>
          `  <url>\n    <loc>${cleanSite}${r.path === '/' ? '/' : r.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.path === '/' ? 'weekly' : 'monthly'}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
      ).join('\n');
      fs.writeFileSync(
        path.join(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
      fs.writeFileSync(
        path.join(dist, 'robots.txt'),
        `User-agent: *\nAllow: /\nDisallow: /checkout\nDisallow: /carrito\nDisallow: /pedido/\nDisallow: /pago/\n\nSitemap: ${cleanSite}/sitemap.xml\n`,
      );
      if (adsenseClient) {
        const publisher = adsenseClient.replace(/^ca-/, '');
        fs.writeFileSync(path.join(dist, 'ads.txt'), `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`);
      }
      // Compatibilidad con alojamiento estático (GitHub Pages): rutas SPA y sin Jekyll.
      // Cada ruta pública tiene su propio index.html para que los enlaces directos
      // respondan 200 (GitHub Pages redirige /tienda → /tienda/). En Vercel las
      // reescrituras de vercel.json siguen funcionando igual.
      const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
      fs.writeFileSync(path.join(dist, '404.html'), indexHtml);
      fs.writeFileSync(path.join(dist, '.nojekyll'), '');
      for (const routePath of [...STATIC_ROUTES.map((r) => r.path), ...EXTRA_STATIC_PATHS]) {
        if (routePath === '/') continue;
        const dir = path.join(dist, routePath.replace(/^\/+/, ''));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), indexHtml);
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || 'https://maison-dao.vercel.app';
  return {
    plugins: [react(), maisonDaoBuildPlugin(siteUrl, env.VITE_ADSENSE_CLIENT || '')],
    server: { port: 5173, host: true },
    preview: { port: 4173, host: true },
    build: {
      target: 'es2022',
      sourcemap: false,
    },
  };
});
