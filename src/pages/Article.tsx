import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Palette, ShoppingBag } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { CandleScene, presetFigures } from '../components/CandleScene';
import { Seo } from '../components/Seo';
import { SITE } from '../config';
import { ARTICLES, articleBySlug } from '../data/journal';
import { formatDate } from '../lib/format';
import { NotFound } from './NotFound';

export function Article() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? articleBySlug(slug) : undefined;

  if (!article) return <NotFound />;

  const related = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const url = `${SITE.url}/diario/${article.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.date,
    dateModified: article.date,
    inLanguage: 'es-CL',
    articleSection: article.category,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: `${SITE.url}/favicon.svg` } },
  };

  return (
    <>
      <Seo
        title={article.title}
        description={article.excerpt}
        path={`/diario/${article.slug}`}
        type="article"
        jsonLd={jsonLd}
      />

      <article className="article-page">
        <div className="container article-page__container">
          <Link to="/diario" className="text-link article-back">
            <ArrowLeft size={16} /> Volver al diario
          </Link>

          <header className="article-head">
            <span className="eyebrow">{article.category}</span>
            <h1>{article.title}</h1>
            <p className="article-head__excerpt">{article.excerpt}</p>
            <div className="article-head__meta">
              <span>{formatDate(article.date)}</span>
              <span>
                <Clock size={14} /> {article.readTime}
              </span>
              <span>Por el taller de {SITE.name}</span>
            </div>
          </header>

          <div className="article-cover">
            <CandleScene
              container={article.cover.container}
              figures={presetFigures(article.cover.figures)}
              ariaLabel={article.title}
            />
          </div>

          <div className="article-body">
            {article.sections.map((section, index) => (
              <section key={section.heading || `section-${index}`} className="article-section">
                {section.heading && <h2>{section.heading}</h2>}
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
                {section.list && (
                  <ul className="article-list">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                {index === 1 && <AdSlot placement="article" format="in-article" className="ad-slot--inline" />}
              </section>
            ))}

            <div className="article-cta">
              <div>
                <span className="eyebrow eyebrow--light">De la lectura a la mesa</span>
                <h2>¿Te dieron ganas de regalar luz?</h2>
                <p>Explora nuestros arreglos o diseña uno único figura por figura.</p>
              </div>
              <div className="article-cta__actions">
                <Link to="/tienda" className="btn btn--cream">
                  <ShoppingBag size={17} /> Ver colección
                </Link>
                <Link to="/diseno" className="btn btn--outline-light">
                  <Palette size={17} /> Diseñar mi velar
                </Link>
              </div>
            </div>
          </div>

          <section className="article-related" aria-label="Más artículos">
            <div className="section-head">
              <div>
                <span className="eyebrow">Sigue leyendo</span>
                <h2>Más del diario</h2>
              </div>
            </div>
            <div className="journal-grid">
              {related.map((item) => (
                <Link key={item.slug} to={`/diario/${item.slug}`} className="journal-card">
                  <div className="journal-card__cover">
                    <CandleScene
                      container={item.cover.container}
                      figures={presetFigures(item.cover.figures)}
                      ariaLabel={item.title}
                    />
                  </div>
                  <div className="journal-card__body">
                    <span className="journal-card__meta">
                      {item.category} · {item.readTime}
                    </span>
                    <h3>{item.title}</h3>
                    <span className="text-link">
                      Leer artículo <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </article>
    </>
  );
}
