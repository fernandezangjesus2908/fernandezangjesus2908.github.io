import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Palette, Sparkles } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { ProductCard } from '../components/ProductCard';
import { QuickView } from '../components/QuickView';
import { Seo } from '../components/Seo';
import { SITE } from '../config';
import { CATEGORIES, PRODUCTS, productById, type CategoryId, type Product } from '../data/products';
import { track } from '../lib/analytics';

type FilterId = CategoryId | 'todos';

export function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('categoria');
  const category: FilterId = categoryParam === 'flores' || categoryParam === 'navidad' ? categoryParam : 'todos';
  const productParam = searchParams.get('producto');

  const [quickView, setQuickView] = useState<Product | null>(() =>
    productParam ? (productById(productParam) ?? null) : null,
  );

  useEffect(() => {
    if (!productParam) return;
    const found = productById(productParam);
    if (found) setQuickView(found);
  }, [productParam]);

  const filtered = category === 'todos' ? PRODUCTS : PRODUCTS.filter((p) => p.category === category);

  useEffect(() => {
    track('view_item_list', {
      item_list_id: `coleccion_${category}`,
      item_list_name: category === 'todos' ? 'Toda la colección' : category === 'flores' ? 'Flores & ramos' : 'Edición navideña',
      items: filtered.map((p) => ({
        item_id: p.id,
        item_name: p.name,
        item_category: category === 'todos' ? 'Colección' : category === 'flores' ? 'Flores & ramos' : 'Edición navideña',
        price: p.price,
        quantity: 1,
      })),
    });
    // Solo cuando cambia el filtro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const selectCategory = (id: FilterId) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'todos') next.delete('categoria');
    else next.set('categoria', id);
    setSearchParams(next, { replace: true });
  };

  const closeQuickView = () => {
    setQuickView(null);
    if (searchParams.has('producto')) {
      const next = new URLSearchParams(searchParams);
      next.delete('producto');
      setSearchParams(next, { replace: true });
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Colección Maison Dao',
    itemListElement: PRODUCTS.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: p.name,
        image: `${SITE.url}${p.image}`,
        description: p.shortDescription,
        brand: { '@type': 'Brand', name: SITE.name },
        offers: {
          '@type': 'Offer',
          price: p.price,
          priceCurrency: SITE.currency,
          availability: 'https://schema.org/InStock',
          url: `${SITE.url}/tienda?producto=${p.id}`,
        },
      },
    })),
  };

  return (
    <>
      <Seo
        title="Colección de velas artesanales"
        description="Explora la colección Maison Dao: ramos de rosas y peonías, ositos, copos de nieve y el Nacimiento Belén. Velas de cera vegetal hechas a mano en México."
        path="/tienda"
        image="/fotos/peonia-coral.webp"
        jsonLd={jsonLd}
      />

      <section className="page-hero page-hero--shop">
        <div className="container page-hero__inner">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Catálogo Maison Dao
            </span>
            <h1>
              La colección <em>hecha a mano</em>
            </h1>
            <p>
              Seis arreglos nacidos en nuestro taller, con cera vegetal de soya y vidrio pensado para quedarse. Cada
              pieza llega lista para regalar.
            </p>
          </div>
          <div className="page-hero__note">
            <Sparkles size={18} />
            <span>
              ¿Buscas algo distinto? <Link to="/diseno">Crea tu propio velar</Link> con las figuras y colores que
              prefieras.
            </span>
          </div>
        </div>
      </section>

      <section className="section section--shop">
        <div className="container">
          <div className="shop-toolbar">
            <div className="filter-pills" role="tablist" aria-label="Filtrar colección">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  className={`filter-pill ${category === cat.id ? 'is-active' : ''}`}
                  onClick={() => selectCategory(cat.id)}
                >
                  {cat.name}
                  <span>
                    {cat.id === 'todos' ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === cat.id).length}
                  </span>
                </button>
              ))}
            </div>
            <span className="shop-count">
              {filtered.length} {filtered.length === 1 ? 'pieza' : 'piezas'}
            </span>
          </div>

          <div className="product-grid product-grid--shop">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickView} />
            ))}
          </div>

          {category === 'navidad' && (
            <p className="shop-category-note">
              La edición navideña se produce en tandas limitadas durante la temporada. ¿Quieres otro color o una
              composición especial? <Link to="/diseno">Pídela a tu gusto en el diseñador.</Link>
            </p>
          )}

          <div className="shop-custom">
            <div>
              <span className="eyebrow eyebrow--light">Diseñador Maison Dao</span>
              <h2>¿Ninguno es exactamente lo que buscas?</h2>
              <p>
                Combina peonías, rosas, ositos, copos y nacimientos en el recipiente que quieras. Arrastra, gira y
                pinta tu arreglo; nosotros seguimos tu patrón al detalle.
              </p>
            </div>
            <Link to="/diseno" className="btn btn--cream btn--lg">
              <Palette size={18} /> Diseñar mi velar <ArrowRight size={18} />
            </Link>
          </div>

          <AdSlot placement="shop" format="horizontal" />
        </div>
      </section>

      <QuickView product={quickView} onClose={closeQuickView} />
    </>
  );
}
