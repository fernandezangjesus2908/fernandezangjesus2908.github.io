import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Gift,
  Heart,
  Leaf,
  MessageCircle,
  Move,
  Palette,
  Sparkles,
  Truck,
} from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { CandleScene, presetFigures } from '../components/CandleScene';
import { ProductCard } from '../components/ProductCard';
import { QuickView } from '../components/QuickView';
import { Seo, organizationJsonLd } from '../components/Seo';
import { SITE } from '../config';
import { ARTICLES } from '../data/journal';
import { BUILDER_PRESETS } from '../data/figures';
import { PRODUCTS, featuredProducts, productById, type Product } from '../data/products';
import { track } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { openWhatsApp } from '../lib/whatsapp';

const TRUST = [
  { icon: Sparkles, title: 'Hecho a mano', text: 'Cada figura se vierte y pinta con calma en nuestro taller.' },
  { icon: Leaf, title: 'Cera vegetal de soya', text: 'Combustión más limpia y un tacto suave, sin parafina.' },
  { icon: Gift, title: 'Listo para regalar', text: 'Caja de regalo, papel de seda y tarjeta para dedicar.' },
  { icon: Truck, title: 'Despacho a todo México', text: `Gratis en compras desde ${formatPrice(SITE.freeShippingThreshold)}. Retiro coordinado.` },
];

const STEPS = [
  { n: '01', title: 'Elige tus figuras', text: 'Peonías, rosas, ositos, copos de nieve o un nacimiento completo.' },
  { n: '02', title: 'Arrástralas a tu gusto', text: 'Mueve, gira y combina colores dentro del recipiente que prefieras.' },
  { n: '03', title: 'Seguimos tu patrón', text: 'Recibimos tu diseño exacto y lo replicamos pieza por pieza en el taller.' },
];

export function Home() {
  const [quickView, setQuickView] = useState<Product | null>(null);
  const featured = featuredProducts();
  const nacimiento = productById('nacimiento-belen');
  const teaserPreset = BUILDER_PRESETS.find((p) => p.id === 'duo-rosas') ?? BUILDER_PRESETS[0];
  const seasonalCount = PRODUCTS.filter((p) => p.category === 'navidad').length;

  useEffect(() => {
    track('view_item_list', {
      item_list_id: 'home_destacados',
      item_list_name: 'Favoritos de la casa',
      items: featured.map((p) => ({
        item_id: p.id,
        item_name: p.name,
        item_category: 'Colección',
        price: p.price,
        quantity: 1,
      })),
    });
    // Solo al montar la portada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationJsonLd,
      {
        '@type': 'WebSite',
        name: SITE.name,
        url: SITE.url,
        inLanguage: 'es-CL',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE.url}/tienda?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'home_cta' });
    openWhatsApp('Hola Maison Dao, quiero que me ayuden a elegir o diseñar un velar especial.');
  };

  return (
    <>
      <Seo
        title="Maison Dao · Velas artesanales y arreglos hechos a mano"
        description="Velas artesanales de cera vegetal: rosas, peonías, ositos, copos de nieve y nacimientos. Diseña tu propio velar arrastrando figuras y recíbelo en casa."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Hero */}
      <section className="hero">
        <div className="hero__wash" aria-hidden="true" />
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Velas artesanales · Taller en México
            </span>
            <h1>
              El arte de regalar <em>luz</em> y calma.
            </h1>
            <p className="hero__lead">
              Rosas, peonías, ositos y nacimientos esculpidos a mano en cera vegetal. Elige un arreglo de nuestra
              colección o crea el tuyo propio, figura por figura.
            </p>
            <div className="hero__actions">
              <Link to="/diseno" className="btn btn--primary btn--lg">
                <Palette size={18} /> Diseña tu velar <ArrowRight size={18} />
              </Link>
              <Link to="/tienda" className="btn btn--ghost btn--lg">
                Ver la colección
              </Link>
            </div>
            <div className="hero__proof">
              <div className="hero__proof-item">
                <strong>100%</strong>
                <span>hecho a mano</span>
              </div>
              <div className="hero__proof-item">
                <strong>Cera de soya</strong>
                <span>origen vegetal</span>
              </div>
              <div className="hero__proof-item">
                <strong>Envío gratis</strong>
                <span>desde {formatPrice(SITE.freeShippingThreshold)}</span>
              </div>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__arch">
              <img
                src="/fotos/hero-peonia.webp"
                alt="Peonía coral y rosas mini en una fuente ovalada de vidrio Maison Dao"
                width={960}
                height={1200}
                fetchPriority="high"
              />
            </div>
            <div className="hero__chip hero__chip--top">
              <span className="hero__chip-icon">
                <Sparkles size={16} />
              </span>
              <div>
                <small>Recién salido del taller</small>
                <strong>Nacimiento Belén</strong>
              </div>
              <Link to="/tienda?categoria=navidad" aria-label="Ver la edición navideña">
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="hero__chip hero__chip--bottom">
              <span className="hero__chip-icon hero__chip-icon--warm">
                <Move size={16} />
              </span>
              <div>
                <strong>Diseña el tuyo</strong>
                <small>Arrastra las figuras a tu gusto</small>
              </div>
            </div>
            <span className="hero__seal" aria-hidden="true">
              <span>MAISON&nbsp;DAO</span>
              <small>L&apos;art de la bougie</small>
            </span>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="trust-strip" aria-label="Nuestros sellos">
        <div className="container trust-strip__grid">
          {TRUST.map((item) => (
            <div key={item.title} className="trust-item">
              <span className="trust-item__icon">
                <item.icon size={20} strokeWidth={1.7} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured collection */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">La colección</span>
              <h2>Los favoritos de la casa</h2>
            </div>
            <Link to="/tienda" className="text-link">
              Ver toda la colección <ArrowRight size={16} />
            </Link>
          </div>
          <div className="product-grid product-grid--home">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickView} featured />
            ))}
          </div>
        </div>
      </section>

      {/* Builder teaser */}
      <section className="builder-teaser">
        <div className="builder-teaser__glow" aria-hidden="true" />
        <div className="container builder-teaser__grid">
          <div className="builder-teaser__copy">
            <span className="eyebrow eyebrow--light">
              <span className="eyebrow__line" aria-hidden="true" /> El diseñador Maison Dao
            </span>
            <h2>
              Tú imaginas la pieza.
              <br />
              <em>Nosotros seguimos tu patrón.</em>
            </h2>
            <p>
              Nuestro diseñador es como mirar tu velar terminado antes de que exista. Arrastra las figuras dentro del
              recipiente, juega con los colores y nosotros lo armamos exactamente como lo dejaste.
            </p>
            <ol className="teaser-steps">
              {STEPS.map((step) => (
                <li key={step.n}>
                  <span>{step.n}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="builder-teaser__actions">
              <Link to="/diseno" className="btn btn--cream btn--lg">
                Abrir el diseñador <ArrowRight size={18} />
              </Link>
              <span className="builder-teaser__note">Sin registro · Guarda y comparte tu diseño</span>
            </div>
          </div>

          <div className="builder-teaser__visual">
            <div className="teaser-stage">
              <CandleScene container={teaserPreset.container} figures={presetFigures(teaserPreset.figures)} />
            </div>
            <div className="teaser-tag teaser-tag--drag">
              <Move size={14} /> Arrastra las figuras
            </div>
            <div className="teaser-tag teaser-tag--color">
              <span className="teaser-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              8 tonos de cera
            </div>
          </div>
        </div>
      </section>

      {/* Publicidad */}
      <div className="container ad-wrap">
        <AdSlot placement="home" format="horizontal" />
      </div>

      {/* Seasonal spotlight */}
      {nacimiento && (
        <section className="section seasonal">
          <div className="container">
            <div className="seasonal__card">
              <div className="seasonal__media">
                <img
                  src={nacimiento.image}
                  alt="Nacimiento Belén en cera marfil dentro de un vaso cuadrado de vidrio"
                  loading="lazy"
                  width={900}
                  height={900}
                />
                <span className="seasonal__sticker">Edición navideña</span>
              </div>
              <div className="seasonal__copy">
                <span className="eyebrow">Nueva tradición · {seasonalCount} piezas de temporada</span>
                <h2>Un pesebre para estrenar diciembre</h2>
                <p>{nacimiento.description}</p>
                <ul className="check-list">
                  {nacimiento.details.slice(0, 3).map((detail) => (
                    <li key={detail}>
                      <Check size={16} /> {detail}
                    </li>
                  ))}
                </ul>
                <div className="seasonal__buy">
                  <div>
                    <small>Desde</small>
                    <strong>{formatPrice(nacimiento.price)}</strong>
                  </div>
                  <button type="button" className="btn btn--primary" onClick={() => setQuickView(nacimiento)}>
                    Ver el Nacimiento Belén <ArrowRight size={17} />
                  </button>
                  <Link to="/tienda?categoria=navidad" className="btn btn--ghost">
                    Toda la edición navideña
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Story */}
      <section className="section section--tint">
        <div className="container story">
          <div className="story__media">
            <img
              src="/fotos/taller.webp"
              alt="Arreglos de velas Maison Dao listos para regalar"
              loading="lazy"
              width={900}
              height={1125}
            />
            <div className="story__stat">
              <strong>Hecho despacio</strong>
              <span>Piezas únicas, nunca idénticas</span>
            </div>
          </div>
          <div className="story__copy">
            <span className="eyebrow">Nuestra manera</span>
            <h2>Cera, color y manos que cuentan historias</h2>
            <p>
              Maison Dao nace del gesto sencillo de encender una vela y convertir la mesa en un lugar especial. Cada
              rosa, osito o copo de nieve se vierte a mano en pequeñas tandas, se pinta con detalle y se deja curar
              hasta alcanzar su mejor color.
            </p>
            <p>
              No producimos en serie: hacemos piezas para regalar, para recordar y para acompañar los momentos que
              importan. Por eso, si se te ocurre una combinación distinta, la creamos contigo.
            </p>
            <div className="story__pillars">
              <div>
                <Heart size={18} />
                <strong>Atención cercana</strong>
                <span>Te acompañamos por WhatsApp antes y después de tu compra.</span>
              </div>
              <div>
                <Leaf size={18} />
                <strong>Materiales nobles</strong>
                <span>Cera vegetal de soya, mecha de algodón y vidrio reutilizable.</span>
              </div>
            </div>
            <Link to="/diseno" className="text-link">
              Crea tu propio arreglo <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Journal */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">El diario de la casa</span>
              <h2>Ideas para regalar y disfrutar</h2>
            </div>
            <Link to="/diario" className="text-link">
              Ver todos los artículos <ArrowRight size={16} />
            </Link>
          </div>
          <div className="journal-grid">
            {ARTICLES.slice(0, 3).map((article) => (
              <Link key={article.slug} to={`/diario/${article.slug}`} className="journal-card">
                <div className="journal-card__cover">
                  <CandleScene
                    container={article.cover.container}
                    figures={presetFigures(article.cover.figures)}
                    ariaLabel={article.title}
                  />
                </div>
                <div className="journal-card__body">
                  <span className="journal-card__meta">
                    {article.category} · {article.readTime}
                  </span>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <span className="text-link">
                    Leer artículo <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="cta-banner">
        <div className="container cta-banner__inner">
          <div>
            <span className="eyebrow eyebrow--light">Hagámoslo juntos</span>
            <h2>¿Tienes una idea en mente? La hacemos realidad.</h2>
            <p>Cuéntanos la ocasión, los colores o la persona a quien quieres sorprender. Te ayudamos a elegir.</p>
          </div>
          <div className="cta-banner__actions">
            <button type="button" className="btn btn--cream btn--lg" onClick={handleWhatsApp}>
              <MessageCircle size={18} /> Hablemos por WhatsApp
            </button>
            <Link to="/diseno" className="btn btn--outline-light btn--lg">
              Diseñar mi velar
            </Link>
          </div>
        </div>
      </section>

      <QuickView product={quickView} onClose={() => setQuickView(null)} />
    </>
  );
}
