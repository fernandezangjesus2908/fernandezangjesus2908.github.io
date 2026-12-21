import { Link } from 'react-router-dom';
import { Instagram, Mail, MessageCircle } from 'lucide-react';
import { SITE, SOCIAL } from '../config';
import { track } from '../lib/analytics';
import { openWhatsApp } from '../lib/whatsapp';
import { BrandLogo } from './Header';

export function Footer() {
  const year = new Date().getFullYear();

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'footer' });
    openWhatsApp('Hola Maison Dao, quisiera hacer una consulta.');
  };

  const openConsent = () => {
    window.dispatchEvent(new CustomEvent('md:open-consent'));
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <BrandLogo />
            <p>
              Velas artesanales de cera vegetal, esculpidas a mano y pensadas para convertir un momento cotidiano en
              un pequeño ritual.
            </p>
            <div className="site-footer__social">
              <button type="button" className="footer-pill" onClick={handleWhatsApp}>
                <MessageCircle size={16} /> WhatsApp
              </button>
              {SITE.instagram && (
                <a className="footer-pill" href={SITE.instagram} target="_blank" rel="noopener noreferrer">
                  <Instagram size={16} /> {SOCIAL.instagramHandle}
                </a>
              )}
              <a className="footer-pill" href={`mailto:${SITE.email}`}>
                <Mail size={16} /> {SITE.email}
              </a>
            </div>
          </div>

          <div className="site-footer__col">
            <h3>Explorar</h3>
            <Link to="/">Inicio</Link>
            <Link to="/tienda">Toda la colección</Link>
            <Link to="/diseno">Diseña tu velar</Link>
            <Link to="/diario">Diario de la casa</Link>
          </div>

          <div className="site-footer__col">
            <h3>Ayuda</h3>
            <Link to="/politicas#envios">Envíos y entregas</Link>
            <Link to="/politicas#cuidados">Cuidados de la vela</Link>
            <Link to="/politicas#cambios">Cambios y devoluciones</Link>
            <Link to="/politicas#faq">Preguntas frecuentes</Link>
            <button type="button" className="footer-linkbtn" onClick={openConsent}>
              Preferencias de cookies
            </button>
          </div>

          <div className="site-footer__col site-footer__col--visit">
            <h3>Visítanos</h3>
            <p>Taller y despachos coordinados por WhatsApp.</p>
            <p>Lunes a sábado · 10:00 a 19:00 h</p>
            <button type="button" className="btn btn--outline-light btn--sm" onClick={handleWhatsApp}>
              Hablemos por WhatsApp
            </button>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {year} Maison Dao. Hecho a mano en México.</span>
          <span className="site-footer__pay">Mercado Pago · WhatsApp Business · Compra protegida</span>
          <Link to="/politicas">Políticas y privacidad</Link>
        </div>
      </div>
    </footer>
  );
}
