import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Palette } from 'lucide-react';
import { CandleScene, presetFigures } from '../components/CandleScene';
import { Seo } from '../components/Seo';
import { BUILDER_PRESETS } from '../data/figures';

export function NotFound() {
  const preset = BUILDER_PRESETS.find((p) => p.id === 'rosa-latte') ?? BUILDER_PRESETS[0];

  return (
    <>
      <Seo
        title="Página no encontrada"
        description="La página que buscas no existe o cambió de lugar."
        path="/404"
        noindex
      />
      <section className="notfound">
        <div className="container notfound__inner">
          <div className="notfound__copy">
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Error 404
            </span>
            <h1>
              Esta luz se <em>apagó</em>
            </h1>
            <p>
              La página que buscas no existe o cambió de lugar. Vuelve al inicio, explora la colección o diseña tu
              propio velar mientras tanto.
            </p>
            <div className="notfound__actions">
              <Link to="/" className="btn btn--primary btn--lg">
                <Flame size={18} /> Volver al inicio
              </Link>
              <Link to="/diseno" className="btn btn--ghost btn--lg">
                <Palette size={18} /> Diseñar mi velar <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <div className="notfound__art">
            <CandleScene container={preset.container} figures={presetFigures(preset.figures)} />
          </div>
        </div>
      </section>
    </>
  );
}
