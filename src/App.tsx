import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { CookieConsent } from './components/CookieConsent';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { NoticeHost } from './components/NoticeHost';
import { trackPageView } from './lib/analytics';
import { Article } from './pages/Article';
import { Builder } from './pages/Builder';
import { Checkout } from './pages/Checkout';
import { Home } from './pages/Home';
import { Journal } from './pages/Journal';
import { NotFound } from './pages/NotFound';
import { OrderConfirmation } from './pages/OrderConfirmation';
import { Pattern } from './pages/Pattern';
import { PaymentResult } from './pages/PaymentResult';
import { Policies } from './pages/Policies';
import { Shop } from './pages/Shop';

function RouteEffects() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
    const timer = window.setTimeout(() => {
      trackPageView(`${location.pathname}${location.search}`, document.title);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search, location.hash, location.key]);

  return null;
}

export default function App() {
  return (
    <div className="app-shell">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <RouteEffects />
      <Header />
      <main id="contenido" className="site-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tienda" element={<Shop />} />
          <Route path="/diseno" element={<Builder />} />
          <Route path="/patron" element={<Pattern />} />
          <Route path="/diario" element={<Journal />} />
          <Route path="/diario/:slug" element={<Article />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pedido/:id" element={<OrderConfirmation />} />
          <Route path="/pago/:status" element={<PaymentResult />} />
          <Route path="/politicas" element={<Policies />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <CookieConsent />
      <NoticeHost />
    </div>
  );
}
