import { useEffect, useRef, useState } from 'react';
import { SITE } from '../config';
import { getConsent, type ConsentState } from '../lib/analytics';

type Placement = 'home' | 'shop' | 'article';

interface Props {
  placement: Placement;
  format?: 'horizontal' | 'rectangle' | 'in-article';
  className?: string;
}

const PLACEMENT_LABEL: Record<Placement, string> = {
  home: 'home-mid',
  shop: 'shop-bottom',
  article: 'article',
};

/**
 * Espacio publicitario compatible con Google AdSense.
 * - Solo carga el anuncio real si hay VITE_ADSENSE_CLIENT, slot y consentimiento de publicidad.
 * - En desarrollo o con VITE_ADS_PREVIEW=true muestra un marcador discreto.
 * - Nunca se coloca en checkout, pago ni confirmación de pedido.
 */
export function AdSlot({ placement, format = 'horizontal', className = '' }: Props) {
  const slot = SITE.adsenseSlots[placement];
  const configured = Boolean(SITE.adsenseClient && slot);
  const preview = SITE.adsPreview || import.meta.env.DEV;
  const [consent, setConsent] = useState<ConsentState | null>(() => getConsent());
  const pushed = useRef(false);

  useEffect(() => {
    const onConsent = (event: Event) => {
      setConsent((event as CustomEvent<ConsentState>).detail);
    };
    window.addEventListener('md:consent', onConsent);
    return () => window.removeEventListener('md:consent', onConsent);
  }, []);

  const canServe = configured && Boolean(consent?.ads);

  useEffect(() => {
    if (!canServe || pushed.current) return;
    pushed.current = true;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      /* el bloqueador de anuncios o la red pueden impedir la carga: no rompemos la página */
    }
  }, [canServe]);

  if (configured && !consent?.ads) return null;
  if (!configured && !preview) return null;

  if (configured && consent?.ads) {
    return (
      <aside className={`ad-slot ad-slot--live ad-slot--${format} ${className}`} aria-label="Publicidad">
        <span className="ad-slot__label">Publicidad</span>
        <ins
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={SITE.adsenseClient}
          data-ad-slot={slot}
          data-ad-format={format === 'in-article' ? 'fluid' : 'auto'}
          data-ad-layout={format === 'in-article' ? 'in-article' : undefined}
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return (
    <aside
      className={`ad-slot ad-slot--preview ad-slot--${format} ${className}`}
      aria-label="Espacio publicitario de ejemplo"
      data-ad-placement={PLACEMENT_LABEL[placement]}
    >
      <span className="ad-slot__label">Publicidad</span>
      <div className="ad-slot__placeholder">
        <strong>Espacio disponible para Google AdSense</strong>
        <span>
          {SITE.adsenseClient
            ? 'Se mostrará cuando la persona acepte cookies publicitarias.'
            : 'Se activa al configurar VITE_ADSENSE_CLIENT y el ID de este bloque.'}
        </span>
      </div>
    </aside>
  );
}
