import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Cookie, X } from 'lucide-react';
import { getConsent, setConsent, type ConsentState } from '../lib/analytics';

/**
 * Banner de consentimiento (RGPD / Ley 21.719 de Chile) con Consent Mode v2.
 * Nada de analítica, publicidad o marketing se carga hasta que la persona acepta.
 */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [draft, setDraft] = useState({ analytics: true, ads: true, marketing: true });
  const [saved, setSaved] = useState<ConsentState | null>(null);

  useEffect(() => {
    setSaved(getConsent());
    const timer = window.setTimeout(() => {
      if (!getConsent()) setVisible(true);
    }, 700);
    const open = () => {
      const existing = getConsent();
      setDraft({
        analytics: existing?.analytics ?? true,
        ads: existing?.ads ?? true,
        marketing: existing?.marketing ?? true,
      });
      setCustomizing(true);
      setVisible(true);
    };
    window.addEventListener('md:open-consent', open);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('md:open-consent', open);
    };
  }, []);

  if (!visible) return null;

  const save = (state: { analytics: boolean; ads: boolean; marketing: boolean }) => {
    const next = setConsent(state);
    setSaved(next);
    setVisible(false);
    setCustomizing(false);
  };

  return (
    <div className="consent" role="dialog" aria-live="polite" aria-label="Preferencias de cookies">
      <div className="consent__panel">
        <div className="consent__top">
          <span className="consent__icon" aria-hidden="true">
            <Cookie size={18} />
          </span>
          <div>
            <strong>Tu privacidad, a tu manera</strong>
            <p>
              Usamos cookies esenciales para que la tienda funcione. Con tu permiso, también sumamos analítica para
              mejorar la experiencia, publicidad de Google AdSense y medición de campañas.
            </p>
          </div>
          {saved && (
            <button type="button" className="icon-btn" onClick={() => setVisible(false)} aria-label="Cerrar">
              <X size={18} />
            </button>
          )}
        </div>

        {customizing && (
          <div className="consent__options">
            <label className="consent__option consent__option--locked">
              <span>
                <strong>Esenciales</strong>
                <small>Carrito, pedido, seguridad y preferencia de cookies. Siempre activas.</small>
              </span>
              <input type="checkbox" checked disabled aria-label="Cookies esenciales siempre activas" />
            </label>
            <label className="consent__option">
              <span>
                <strong>Analítica</strong>
                <small>Google Analytics 4 y etiquetas para entender qué páginas y productos gustan más.</small>
              </span>
              <input
                type="checkbox"
                checked={draft.analytics}
                onChange={(e) => setDraft((d) => ({ ...d, analytics: e.target.checked }))}
              />
            </label>
            <label className="consent__option">
              <span>
                <strong>Publicidad</strong>
                <small>Permite mostrar anuncios de Google AdSense y medir su rendimiento.</small>
              </span>
              <input
                type="checkbox"
                checked={draft.ads}
                onChange={(e) => setDraft((d) => ({ ...d, ads: e.target.checked }))}
              />
            </label>
            <label className="consent__option">
              <span>
                <strong>Marketing</strong>
                <small>Meta Pixel para medir campañas de Instagram y Facebook.</small>
              </span>
              <input
                type="checkbox"
                checked={draft.marketing}
                onChange={(e) => setDraft((d) => ({ ...d, marketing: e.target.checked }))}
              />
            </label>
          </div>
        )}

        <div className="consent__actions">
          {!customizing ? (
            <button type="button" className="consent__link" onClick={() => setCustomizing(true)}>
              Personalizar <ChevronUp size={14} />
            </button>
          ) : (
            <button type="button" className="consent__link" onClick={() => setCustomizing(false)}>
              Ocultar opciones <ChevronDown size={14} />
            </button>
          )}
          <div className="consent__buttons">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => save({ analytics: false, ads: false, marketing: false })}>
              Solo esenciales
            </button>
            {customizing ? (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => save(draft)}>
                Guardar preferencias
              </button>
            ) : (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => save({ analytics: true, ads: true, marketing: true })}>
                Aceptar todo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
