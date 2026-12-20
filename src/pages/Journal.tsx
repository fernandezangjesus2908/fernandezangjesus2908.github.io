import { Link } from 'react-router-dom';
import { ArrowRight, Palette } from 'lucide-react';
import { CandleScene, presetFigures } from '../components/CandleScene';
import { Seo } from '../components/Seo';
import { SITE } from '../config';
import { ARTICLES } from '../data/journal';
import { formatDate } from '../lib/format';

export function Journal() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Diario de la casa · Maison Dao',
    url: `${SITE.url}/diario`,
    blogPost: ARTICLES.map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      datePublished: a.date,
      url: `${SITE.url}/diario/${a.slug}`,
    })),
  };

  return (
    <>
      <Seo
        title="Diario de la casa"
        description="Guías para cuidar velas artesanales, ideas de regalo, historias del taller y consejos para combinar colores. El diario de Maison Dao."
        path="/diario"
        jsonLd={jsonLd}
      />

      <section className="page-hero page-hero--journal">
        <div className="container page-hero__inner">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> El diario de la casa
            </span>
            <h1>
              Historias, rituales y <em>buenas ideas</em>
            </h1>
            <p>
              Todo lo que aprendimos vertiendo cera, combinando colores y acompañando regalos. Para que tu vela dure
              más y tu próximo obsequio tenga algo especial.
            </p>
          </div>
        </div>
      </section>

      <section className="section section--journal">
        <div className="container">
          <div className="journal-grid journal-grid--all">
            {ARTICLES.map((article) => (
              <article key={article.slug} className="journal-card journal-card--wide">
                <Link to={`/diario/${article.slug}`} className="journal-card__cover" aria-label={article.title}>
                  <CandleScene
                    container={article.cover.container}
                    figures={presetFigures(article.cover.figures)}
                    ariaLabel={article.title}
                  />
                </Link>
                <div className="journal-card__body">
                  <span className="journal-card__meta">
                    {article.category} · {formatDate(article.date)} · {article.readTime}
                  </span>
                  <h2>
                    <Link to={`/diario/${article.slug}`}>{article.title}</Link>
                  </h2>
                  <p>{article.excerpt}</p>
                  <Link to={`/diario/${article.slug}`} className="text-link">
                    Leer artículo <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="journal-cta">
            <div>
              <span className="eyebrow">Pasa de la inspiración a la mesa</span>
              <h2>Diseña un velar con las figuras y colores que más te gusten</h2>
            </div>
            <Link to="/diseno" className="btn btn--primary btn--lg">
              <Palette size={18} /> Abrir el diseñador
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
