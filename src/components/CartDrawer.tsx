import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { SITE } from '../config';
import { useStore, type CartItem } from '../context/StoreContext';
import { track, type AnalyticsItem } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { CandleScene } from './CandleScene';

export function cartAnalyticsItems(cart: CartItem[]): AnalyticsItem[] {
  return cart.map((item) => ({
    item_id: item.kind === 'custom' ? `custom-${item.patternCode || item.id}` : item.id,
    item_name: item.kind === 'custom' ? 'Diseño personalizado' : item.name,
    item_category: item.category || 'Colección',
    item_variant: item.variant,
    price: item.price,
    quantity: item.qty,
  }));
}

export function CartDrawer() {
  const { cart, cartCount, subtotal, isCartOpen, closeCart, updateQty, removeItem } = useStore();
  const navigate = useNavigate();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isCartOpen) closeRef.current?.focus();
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const remaining = Math.max(0, SITE.freeShippingThreshold - subtotal);
  const progress = Math.min(100, Math.round((subtotal / SITE.freeShippingThreshold) * 100));

  const goCheckout = () => {
    track('begin_checkout', {
      value: subtotal,
      currency: SITE.currency,
      items: cartAnalyticsItems(cart),
      num_items: cartCount,
      location: 'cart_drawer',
    });
    closeCart();
    navigate('/checkout');
  };

  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && closeCart()}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Tu bolsa de compras">
        <div className="cart-drawer__head">
          <div>
            <span className="eyebrow">Tu selección</span>
            <h2>
              Tu bolsa <span>({cartCount})</span>
            </h2>
          </div>
          <button ref={closeRef} type="button" className="icon-btn" onClick={closeCart} aria-label="Cerrar bolsa">
            <X size={20} />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="cart-drawer__empty">
            <span className="cart-drawer__empty-icon">
              <ShoppingBag size={26} />
            </span>
            <h3>Tu bolsa está esperando luz</h3>
            <p>Descubre la colección o diseña un velar único figura por figura.</p>
            <Link to="/tienda" className="btn btn--primary" onClick={closeCart}>
              Ver la colección
            </Link>
            <Link to="/diseno" className="btn btn--ghost" onClick={closeCart}>
              Diseñar mi velar
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer__ship">
              <div className="cart-drawer__ship-text">
                <Truck size={16} />
                {remaining > 0 ? (
                  <span>
                    Te faltan <strong>{formatPrice(remaining)}</strong> para el despacho gratis
                  </span>
                ) : (
                  <span>
                    <strong>¡Listo!</strong> Tu despacho es gratis
                  </span>
                )}
              </div>
              <div className="ship-progress" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>

            <ul className="cart-drawer__list">
              {cart.map((item) => (
                <li key={item.id} className="cart-item">
                  <div className="cart-item__thumb">
                    {item.kind === 'custom' && item.pattern ? (
                      <CandleScene container={item.pattern.container} figures={item.pattern.figures} />
                    ) : (
                      <img src={item.image} alt={item.name} loading="lazy" />
                    )}
                  </div>
                  <div className="cart-item__body">
                    <div className="cart-item__top">
                      <div>
                        <h3>{item.name}</h3>
                        {item.summary && <p>{item.summary}</p>}
                        {item.variant && !item.summary && <p>{item.variant}</p>}
                      </div>
                      <button
                        type="button"
                        className="icon-btn icon-btn--sm"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Quitar ${item.name} de la bolsa`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="cart-item__bottom">
                      <div className="qty-stepper" aria-label={`Cantidad de ${item.name}`}>
                        <button type="button" onClick={() => updateQty(item.id, item.qty - 1)} aria-label="Restar uno">
                          <Minus size={14} />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.qty + 1)}
                          disabled={item.qty >= 20}
                          aria-label="Sumar uno"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <strong>{formatPrice(item.price * item.qty)}</strong>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="cart-drawer__foot">
              <div className="summary-row summary-row--total">
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <p className="cart-drawer__note">El despacho se calcula en el siguiente paso. Retiro coordinado disponible.</p>
              <button type="button" className="btn btn--primary btn--block btn--lg" onClick={goCheckout}>
                Ir a pagar <ArrowRight size={18} />
              </button>
              <div className="cart-drawer__links">
                <Link to="/diseno" onClick={closeCart}>
                  Personalizar un velar
                </Link>
                <button type="button" onClick={closeCart}>
                  Seguir comprando
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
