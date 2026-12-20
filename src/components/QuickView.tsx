import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import { SITE } from '../config';
import { useStore } from '../context/StoreContext';
import { categoryName, type Product } from '../data/products';
import { track } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { openWhatsApp } from '../lib/whatsapp';
import { PRODUCT_PRESET } from '../data/presets';

interface Props {
  product: Product | null;
  onClose: () => void;
}

export function QuickView({ product, onClose }: Props) {
  const { addItem } = useStore();
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setQty(1);
    setImageIndex(0);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    track('view_item', {
      currency: SITE.currency,
      value: product.price,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: categoryName(product.category),
          price: product.price,
          quantity: 1,
        },
      ],
    });
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
    // Solo se ejecuta al abrir un producto distinto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) return null;

  const gallery = product.gallery.length ? product.gallery : [product.image];
  const activeImage = gallery[imageIndex] || product.image;

  const handleAdd = () => {
    const total = product.price * qty;
    addItem(
      {
        id: product.id,
        kind: 'product',
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        category: categoryName(product.category),
        variant: product.size,
      },
      qty,
    );
    onCloseRef.current();
    track('add_to_cart', {
      currency: SITE.currency,
      value: total,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: categoryName(product.category),
          item_variant: product.size,
          price: product.price,
          quantity: qty,
        },
      ],
      location: 'quick_view',
    });
  };

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'quick_view', item_id: product.id });
    openWhatsApp(
      `Hola Maison Dao, me interesa «${product.name}» (${formatPrice(product.price)}). ¿Me ayudan a confirmar disponibilidad y entrega? ${SITE.url}/tienda?producto=${product.id}`,
    );
  };

  const preset = PRODUCT_PRESET[product.id];

  return (
    <div className="modal-backdrop quickview-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="quickview" role="dialog" aria-modal="true" aria-labelledby="quickview-title" ref={dialogRef}>
        <button ref={closeRef} type="button" className="icon-btn quickview__close" onClick={onClose} aria-label="Cerrar detalle">
          <X size={20} />
        </button>

        <div className="quickview__gallery">
          <div className="quickview__main">
            <img src={activeImage} alt={`${product.name} — foto ${imageIndex + 1}`} width={900} height={900} />
            {product.badge && <span className="product-card__badge">{product.badge}</span>}
          </div>
          {gallery.length > 1 && (
            <div className="quickview__thumbs">
              {gallery.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  className={index === imageIndex ? 'is-active' : ''}
                  onClick={() => setImageIndex(index)}
                  aria-label={`Ver foto ${index + 1} de ${product.name}`}
                >
                  <img src={image} alt="" width={120} height={120} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="quickview__info">
          <span className="eyebrow">{categoryName(product.category)}</span>
          <h2 id="quickview-title">{product.name}</h2>
          <p className="quickview__price">{formatPrice(product.price)}</p>
          <p className="quickview__desc">{product.description}</p>

          <ul className="quickview__details">
            {product.details.map((detail) => (
              <li key={detail}>
                <Check size={16} /> {detail}
              </li>
            ))}
          </ul>

          <div className="quickview__size">
            <span>Formato</span>
            <strong>{product.size}</strong>
          </div>

          <div className="quickview__buy">
            <div className="qty-stepper qty-stepper--lg" aria-label="Cantidad">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Restar uno">
                <Minus size={16} />
              </button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Sumar uno">
                <Plus size={16} />
              </button>
            </div>
            <button type="button" className="btn btn--primary btn--lg quickview__add" onClick={handleAdd}>
              Añadir a la bolsa · {formatPrice(product.price * qty)}
            </button>
          </div>

          <div className="quickview__secondary">
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleWhatsApp}>
              Pedir por WhatsApp
            </button>
            {preset && (
              <Link to={`/diseno?preset=${preset}`} className="btn btn--ghost btn--sm" onClick={onClose}>
                Personalizar colores
              </Link>
            )}
          </div>

          <div className="quickview__trust">
            <span>
              <Truck size={16} /> Despacho gratis desde {formatPrice(SITE.freeShippingThreshold)}
            </span>
            <span>
              <ShieldCheck size={16} /> Pago seguro con Mercado Pago
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
