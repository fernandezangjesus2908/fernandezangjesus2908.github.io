import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Flame, Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { IS_DEMO, SITE, WHATSAPP } from '../config';
import { formatPrice } from '../lib/format';
import { useStore } from '../context/StoreContext';
import { track } from '../lib/analytics';
import { openWhatsApp } from '../lib/whatsapp';

const NAV = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/tienda', label: 'Colección' },
  { to: '/diseno', label: 'Diseña tu velar', accent: true },
  { to: '/diario', label: 'Diario' },
];

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className={`brand ${compact ? 'brand--compact' : ''}`} aria-label="Maison Dao, ir al inicio">
      <span className="brand__mark" aria-hidden="true">
        <Flame size={20} strokeWidth={1.6} />
      </span>
      <span className="brand__text">
        <span className="brand__name">MAISON DAO</span>
        <span className="brand__tag">{compact ? 'Velas artesanales' : "L'art de la bougie"}</span>
      </span>
    </Link>
  );
}

export function Header() {
  const { cartCount, openCart } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'header' });
    openWhatsApp('Hola Maison Dao, me gustaría recibir orientación para elegir o diseñar mi velar.');
  };

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="announce">
        <div className="container announce__inner">
          <span>Despacho gratis desde {formatPrice(SITE.freeShippingThreshold)} · Hecho a mano en México</span>
          {IS_DEMO && <span className="announce__demo">Vista demo</span>}
        </div>
      </div>
      <div className="site-header__bar">
        <div className="container site-header__inner">
          <BrandLogo />

          <nav className="main-nav" aria-label="Navegación principal">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `main-nav__link ${item.accent ? 'main-nav__link--accent' : ''} ${isActive ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="site-header__actions">
            <button
              type="button"
              className="icon-btn header-wa"
              onClick={handleWhatsApp}
              aria-label={WHATSAPP.configured ? 'Escribir por WhatsApp' : 'WhatsApp por configurar'}
              title="Escríbenos por WhatsApp"
            >
              <MessageCircle size={20} />
            </button>
            <button type="button" className="cart-btn" onClick={openCart} aria-label={`Abrir bolsa, ${cartCount} productos`}>
              <ShoppingBag size={20} />
              <span className="cart-btn__label">Bolsa</span>
              {cartCount > 0 && <span className="cart-btn__badge">{cartCount > 99 ? '99+' : cartCount}</span>}
            </button>
            <button
              type="button"
              className="icon-btn menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Navegación móvil">
          <div className="container">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="mobile-nav__link">
                {item.label}
                <span aria-hidden="true">→</span>
              </NavLink>
            ))}
            <button type="button" className="btn btn--primary btn--block" onClick={handleWhatsApp}>
              <MessageCircle size={17} /> Escríbenos por WhatsApp
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
