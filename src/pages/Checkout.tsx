import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { CandleScene } from '../components/CandleScene';
import { Seo } from '../components/Seo';
import { IS_DEMO, SITE, STORAGE_KEYS, WHATSAPP } from '../config';
import { cartItemToOrderItem, useStore } from '../context/StoreContext';
import { getAttribution, track } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import {
  buildWhatsAppMessage,
  createOrderId,
  orderToApiPayload,
  saveOrder,
  type CustomerInfo,
  type Order,
} from '../lib/orders';
import { getWhatsAppUrl, notify, openWhatsApp } from '../lib/whatsapp';
import { cartAnalyticsItems } from '../components/CartDrawer';

const REGIONS = [
  'Aguascalientes',
  'Baja California',
  'Baja California Sur',
  'Campeche',
  'Chiapas',
  'Chihuahua',
  'Ciudad de México',
  'Coahuila',
  'Colima',
  'Durango',
  'Estado de México',
  'Guanajuato',
  'Guerrero',
  'Hidalgo',
  'Jalisco',
  'Michoacán',
  'Morelos',
  'Nayarit',
  'Nuevo León',
  'Oaxaca',
  'Puebla',
  'Querétaro',
  'Quintana Roo',
  'San Luis Potosí',
  'Sinaloa',
  'Sonora',
  'Tabasco',
  'Tamaulipas',
  'Tlaxcala',
  'Veracruz',
  'Yucatán',
  'Zacatecas',
];

const REGION_CODES: Record<string, string> = {
  'MX-AGU': 'Aguascalientes',
  'MX-BCN': 'Baja California',
  'MX-BCS': 'Baja California Sur',
  'MX-CAM': 'Campeche',
  'MX-CHP': 'Chiapas',
  'MX-CHH': 'Chihuahua',
  'MX-CMX': 'Ciudad de México',
  'MX-COA': 'Coahuila',
  'MX-COL': 'Colima',
  'MX-DUR': 'Durango',
  'MX-MEX': 'Estado de México',
  'MX-GUA': 'Guanajuato',
  'MX-GRO': 'Guerrero',
  'MX-HID': 'Hidalgo',
  'MX-JAL': 'Jalisco',
  'MX-MIC': 'Michoacán',
  'MX-MOR': 'Morelos',
  'MX-NAY': 'Nayarit',
  'MX-NLE': 'Nuevo León',
  'MX-OAX': 'Oaxaca',
  'MX-PUE': 'Puebla',
  'MX-QUE': 'Querétaro',
  'MX-ROO': 'Quintana Roo',
  'MX-SLP': 'San Luis Potosí',
  'MX-SIN': 'Sinaloa',
  'MX-SON': 'Sonora',
  'MX-TAB': 'Tabasco',
  'MX-TAM': 'Tamaulipas',
  'MX-TLA': 'Tlaxcala',
  'MX-VER': 'Veracruz',
  'MX-YUC': 'Yucatán',
  'MX-ZAC': 'Zacatecas',
};

interface ReverseGeoResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  principalSubdivisionCode?: string;
  countryCode?: string;
}

function normalizeGeo(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchRegion(name: string | undefined, code: string | undefined): string | null {
  if (code && REGION_CODES[code.toUpperCase()]) return REGION_CODES[code.toUpperCase()];
  if (!name) return null;
  const norm = normalizeGeo(name);
  const exact = REGIONS.find((region) => normalizeGeo(region) === norm);
  if (exact) return exact;
  if (norm.includes('veracruz')) return 'Veracruz';
  if (norm.includes('michoacan')) return 'Michoacán';
  if (norm.includes('coahuila')) return 'Coahuila';
  if (norm.includes('estado de mexico') || norm === 'mexico') return 'Estado de México';
  if (norm.includes('ciudad de mexico') || norm === 'cdmx') return 'Ciudad de México';
  return REGIONS.find((region) => normalizeGeo(region).startsWith(norm) || norm.startsWith(normalizeGeo(region))) ?? null;
}

type FieldErrors = Partial<Record<keyof CustomerInfo, string>>;

const INITIAL_FORM: CustomerInfo = {
  name: '',
  phone: '',
  email: '',
  delivery: 'despacho',
  region: '',
  comuna: '',
  address: '',
  notes: '',
};

type PreferenceResponse = {
  ok?: boolean;
  api?: string;
  init_point?: string;
  checkout_url?: string;
  sandbox_init_point?: string;
  preference_id?: string;
  preferenceId?: string;
  mp_order_id?: string;
  code?: string;
  message?: string;
};

async function createMercadoPagoPreference(order: Order): Promise<
  { ok: true; initPoint: string; mpOrderId?: string } | { ok: false; code: string; message: string }
> {
  try {
    const response = await fetch(`${SITE.apiBase}/api/mp/preference`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderToApiPayload(order)),
    });
    let data: PreferenceResponse | null = null;
    try {
      data = (await response.json()) as PreferenceResponse;
    } catch {
      data = null;
    }
    // La API de Orders devuelve checkout_url; se acepta init_point por compatibilidad.
    const initPoint = data?.checkout_url || data?.init_point || data?.sandbox_init_point;
    if (response.ok && data?.ok && initPoint) {
      return { ok: true, initPoint, mpOrderId: data.mp_order_id || data.preference_id || data.preferenceId };
    }
    return {
      ok: false,
      code: data?.code || `http_${response.status}`,
      message: data?.message || 'No pudimos iniciar el pago con Mercado Pago.',
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: 'No pudimos conectar con la pasarela de pago. Revisa tu conexión e inténtalo otra vez.',
    };
  }
}

export function Checkout() {
  const { cart, subtotal, clearCart, openCart } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<CustomerInfo>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'success' | 'error'>('idle');
  const [geoMessage, setGeoMessage] = useState('');
  const startedTrack = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const shipping = form.delivery === 'retiro' ? 0 : subtotal >= SITE.freeShippingThreshold ? 0 : SITE.shippingCost;
  const total = subtotal + shipping;
  const analyticsItems = useMemo(() => cartAnalyticsItems(cart), [cart]);

  useEffect(() => {
    if (startedTrack.current || cart.length === 0) return;
    startedTrack.current = true;
    track('begin_checkout', {
      value: subtotal,
      currency: SITE.currency,
      items: analyticsItems,
      num_items: cart.reduce((sum, item) => sum + item.qty, 0),
      location: 'checkout',
    });
    // Solo una vez al entrar al checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateField = <K extends keyof CustomerInfo>(field: K, value: CustomerInfo[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  };

  const handleUseLocation = () => {
    if (form.delivery !== 'despacho') return;
    if (!('geolocation' in navigator)) {
      setGeoStatus('error');
      setGeoMessage('Tu navegador no permite usar la ubicación. Completa tu estado y municipio manualmente.');
      return;
    }
    setGeoStatus('locating');
    setGeoMessage('Solicitando permiso de ubicación al navegador…');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Redondeamos a 3 decimales (~110 m): suficiente para estado y municipio, sin guardar la ubicación exacta.
          const lat = position.coords.latitude.toFixed(3);
          const lng = position.coords.longitude.toFixed(3);
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=es`,
          );
          if (!response.ok) throw new Error('reverse_geocode_failed');
          const data = (await response.json()) as ReverseGeoResponse;
          if (data.countryCode && data.countryCode !== 'MX') {
            setGeoStatus('error');
            setGeoMessage(
              'Parece que estás fuera de México. Elige tu estado manualmente o escríbenos por WhatsApp para coordinar un envío internacional.',
            );
            track('location_prefill', { method: 'gps', success: false, reason: 'outside_mx' });
            return;
          }
          const region = matchRegion(data.principalSubdivision, data.principalSubdivisionCode);
          const rawMunicipality =
            region === 'Ciudad de México' ? data.locality || data.city : data.city || data.locality;
          const municipality = rawMunicipality?.trim();
          if (region) {
            setForm((prev) => ({
              ...prev,
              region,
              comuna: municipality && municipality.length >= 2 ? municipality : prev.comuna,
            }));
            setErrors((prev) => ({ ...prev, region: undefined, comuna: undefined }));
          } else if (municipality && municipality.length >= 2) {
            setForm((prev) => ({ ...prev, comuna: municipality }));
            setErrors((prev) => ({ ...prev, comuna: undefined }));
          }
          setFormError('');
          if (region && municipality) {
            setGeoStatus('success');
            setGeoMessage(
              `Ubicación detectada: ${municipality}, ${region}. Revisa que sea correcta y agrega tu calle, número y código postal.`,
            );
          } else if (region) {
            setGeoStatus('success');
            setGeoMessage(`Detectamos ${region}. Elige tu municipio o alcaldía manualmente.`);
          } else {
            setGeoStatus('error');
            setGeoMessage('Detectamos tu ubicación, pero no reconocimos tu estado. Selecciónalo manualmente.');
          }
          track('location_prefill', { method: 'gps', success: Boolean(region), country: 'MX' });
        } catch {
          setGeoStatus('error');
          setGeoMessage('No pudimos obtener tu estado y municipio en este momento. Complétalos manualmente.');
          track('location_prefill', { method: 'gps', success: false, reason: 'geocode_failed' });
        }
      },
      (error) => {
        setGeoStatus('error');
        setGeoMessage(
          error.code === error.PERMISSION_DENIED
            ? 'No diste permiso de ubicación. Puedes completar tu estado y municipio manualmente.'
            : 'No pudimos obtener tu ubicación. Inténtalo de nuevo o complétala manualmente.',
        );
        track('location_prefill', { method: 'gps', success: false, reason: 'unavailable' });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  const validate = (): CustomerInfo | null => {
    const next: FieldErrors = {};
    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();
    const comuna = form.comuna.trim();
    const address = form.address.trim();

    if (name.length < 3) next.name = 'Ingresa tu nombre y apellido.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) next.phone = 'Ingresa un WhatsApp válido (ej. +52 55 0000 0000).';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Revisa el formato de tu correo.';
    if (form.delivery === 'despacho') {
      if (!form.region) next.region = 'Selecciona tu estado.';
      if (comuna.length < 2) next.comuna = 'Ingresa tu municipio o alcaldía.';
      if (address.length < 6) next.address = 'Ingresa calle, número, colonia y código postal.';
    }

    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      setFormError('Revisa los campos marcados para continuar.');
      window.setTimeout(() => {
        const el = document.getElementById(`checkout-${first}`);
        el?.focus();
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 30);
      return null;
    }
    return {
      ...form,
      name,
      phone,
      email,
      comuna: form.delivery === 'despacho' ? comuna : '',
      address: form.delivery === 'despacho' ? address : '',
      notes: form.notes.trim(),
    };
  };

  const buildOrder = (customer: CustomerInfo, channel: Order['channel']): Order => ({
    id: createOrderId(),
    createdAt: new Date().toISOString(),
    channel,
    status: channel === 'whatsapp' ? 'whatsapp' : 'pendiente',
    items: cart.map(cartItemToOrderItem),
    subtotal,
    shipping,
    total,
    currency: SITE.currency,
    customer,
    attribution: getAttribution(),
  });

  const sendOrderToWebhook = (order: Order) => {
    try {
      void fetch(`${SITE.apiBase}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order, website: '' }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      /* el pedido ya quedó guardado y el mensaje de WhatsApp es la fuente principal */
    }
  };

  const continueByWhatsApp = (order: Order, options: { openDirect: boolean }) => {
    saveOrder(order);
    sendOrderToWebhook(order);
    track('whatsapp_click', {
      location: 'checkout',
      value: order.total,
      currency: order.currency,
    });
    track('order_whatsapp', {
      value: order.total,
      currency: order.currency,
      items: analyticsItems,
      order_id: order.id,
    });
    clearCart();

    if (options.openDirect) {
      openWhatsApp(buildWhatsAppMessage(order));
      navigate(`/pedido/${order.id}?canal=whatsapp`);
      return;
    }
    if (WHATSAPP.configured) {
      window.location.href = getWhatsAppUrl(buildWhatsAppMessage(order));
      return;
    }
    openWhatsApp(buildWhatsAppMessage(order));
    navigate(`/pedido/${order.id}?canal=whatsapp`);
  };

  const handleMercadoPago = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const customer = validate();
    if (!customer) return;
    if (!SITE.mpEnabled) {
      handleWhatsAppOrder();
      return;
    }

    setSubmitting(true);
    const order = buildOrder(customer, 'mercadopago');
    saveOrder(order);
    track('add_payment_info', {
      value: order.total,
      currency: order.currency,
      items: analyticsItems,
      payment_type: 'mercadopago',
    });

    try {
      const result = await createMercadoPagoPreference(order);
      if (result.ok) {
        try {
          localStorage.setItem(
            STORAGE_KEYS.pendingCheckout,
            JSON.stringify({ orderId: order.id, mpOrderId: result.mpOrderId, at: Date.now() }),
          );
        } catch {
          /* sin almacenamiento: el pedido ya está guardado */
        }
        window.location.assign(result.initPoint);
        return;
      }

      // Si Mercado Pago aún no está conectado o falla la pasarela, pasamos el pedido a WhatsApp.
      const fallback: Order = { ...order, channel: 'whatsapp', status: 'whatsapp' };
      saveOrder(fallback);
      const notConfigured = result.code === 'mp_not_configured';
      notify(
        notConfigured ? 'Mercado Pago aún no está conectado' : 'No pudimos abrir Mercado Pago',
        notConfigured
          ? `Guardamos tu pedido ${order.id} y lo pasamos a WhatsApp para que puedas coordinarlo directamente. Cuando conectes tu cuenta de Mercado Pago, el pago con tarjeta se activará automáticamente.`
          : `Guardamos tu pedido ${order.id} y lo pasamos a WhatsApp para que no pierdas tu selección. Detalle: ${result.message}`,
      );
      continueByWhatsApp(fallback, { openDirect: false });
    } catch {
      const fallback: Order = { ...order, channel: 'whatsapp', status: 'whatsapp' };
      saveOrder(fallback);
      notify(
        'No pudimos abrir Mercado Pago',
        `Guardamos tu pedido ${order.id} y lo pasamos a WhatsApp para que puedas coordinarlo directamente.`,
      );
      continueByWhatsApp(fallback, { openDirect: false });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppOrder = () => {
    if (submitting) return;
    const customer = validate();
    if (!customer) return;
    const order = buildOrder(customer, 'whatsapp');
    continueByWhatsApp(order, { openDirect: true });
  };

  if (cart.length === 0) {
    return (
      <>
        <Seo title="Finalizar compra" description="Completa tu pedido Maison Dao." path="/checkout" noindex />
        <section className="section">
          <div className="container empty-state">
            <span className="empty-state__icon">
              <ShoppingBag size={26} />
            </span>
            <h1>Tu bolsa está vacía</h1>
            <p>Agrega un arreglo de la colección o diseña tu propio velar antes de pasar al pago.</p>
            <div className="empty-state__actions">
              <Link to="/tienda" className="btn btn--primary">
                Ver la colección
              </Link>
              <Link to="/diseno" className="btn btn--ghost">
                Diseñar mi velar
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Seo title="Finalizar compra" description="Completa tus datos de entrega y paga con Mercado Pago o pide por WhatsApp." path="/checkout" noindex />

      <section className="checkout-page">
        <div className="container">
          <div className="checkout-top">
            <Link to="/tienda" className="text-link">
              <ArrowLeft size={16} /> Seguir comprando
            </Link>
            <span className="checkout-steps" aria-label="Pasos de compra">
              <span className="is-done">Bolsa</span>
              <i aria-hidden="true" />
              <span className="is-active">Entrega y pago</span>
              <i aria-hidden="true" />
              <span>Confirmación</span>
            </span>
          </div>

          <header className="checkout-head">
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Último paso
            </span>
            <h1>
              Finaliza tu <em>pedido</em>
            </h1>
            <p>Completa tus datos de entrega y elige cómo prefieres pagar. Te acompañamos en todo momento.</p>
          </header>

          {IS_DEMO && (
            <div className="demo-callout">
              <ShieldCheck size={18} />
              <p>
                <strong>Estás en la vista demo.</strong> El pago con Mercado Pago se activa al conectar tus
                credenciales y el pedido por WhatsApp al configurar tu número real. Mientras tanto, tu pedido se guarda
                en este dispositivo y el mensaje de WhatsApp se muestra como vista previa.
              </p>
            </div>
          )}

          <div className="checkout-layout">
            <form ref={formRef} className="checkout-form" onSubmit={handleMercadoPago} noValidate>
              <section className="form-card">
                <div className="form-card__head">
                  <span className="step-dot">1</span>
                  <div>
                    <h2>Datos de contacto</h2>
                    <p>Para coordinar la entrega y enviarte el comprobante.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <div className={`field ${errors.name ? 'has-error' : ''}`}>
                    <label htmlFor="checkout-name">Nombre y apellido *</label>
                    <input
                      id="checkout-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Tu nombre y apellido"
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'error-name' : undefined}
                    />
                    {errors.name && (
                      <span className="field__error" id="error-name">
                        {errors.name}
                      </span>
                    )}
                  </div>
                  <div className={`field ${errors.phone ? 'has-error' : ''}`}>
                    <label htmlFor="checkout-phone">WhatsApp *</label>
                    <input
                      id="checkout-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+52 55 0000 0000"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                    />
                    {errors.phone && (
                      <span className="field__error" id="error-phone">
                        {errors.phone}
                      </span>
                    )}
                  </div>
                  <div className={`field field--full ${errors.email ? 'has-error' : ''}`}>
                    <label htmlFor="checkout-email">
                      Correo electrónico <span className="field__optional">(opcional)</span>
                    </label>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="tucorreo@ejemplo.mx"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                    />
                    {errors.email && (
                      <span className="field__error" id="error-email">
                        {errors.email}
                      </span>
                    )}
                  </div>
                </div>
              </section>

              <section className="form-card">
                <div className="form-card__head">
                  <span className="step-dot">2</span>
                  <div>
                    <h2>Entrega</h2>
                    <p>Despachamos a todo México o coordinamos un retiro por WhatsApp.</p>
                  </div>
                </div>

                <div className="delivery-toggle" role="radiogroup" aria-label="Tipo de entrega">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.delivery === 'despacho'}
                    className={form.delivery === 'despacho' ? 'is-active' : ''}
                    onClick={() => updateField('delivery', 'despacho')}
                  >
                    <Truck size={20} />
                    <span>
                      <strong>Despacho a domicilio</strong>
                      <small>
                        {subtotal >= SITE.freeShippingThreshold
                          ? 'Gratis en este pedido'
                          : `${formatPrice(SITE.shippingCost)} · 2 a 5 días hábiles`}
                      </small>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.delivery === 'retiro'}
                    className={form.delivery === 'retiro' ? 'is-active' : ''}
                    onClick={() => updateField('delivery', 'retiro')}
                  >
                    <MapPin size={20} />
                    <span>
                      <strong>Retiro coordinado</strong>
                      <small>Sin costo · Coordinamos por WhatsApp</small>
                    </span>
                  </button>
                </div>

                {form.delivery === 'despacho' ? (
                  <>
                    <div className="geo-row">
                      <span className="geo-row__icon" aria-hidden="true">
                        <MapPin size={18} />
                      </span>
                      <div className="geo-row__text">
                        <strong>Completa tu estado y municipio automáticamente</strong>
                        <small>
                          Con tu permiso, usamos tu ubicación aproximada solo para sugerir tu estado y municipio. No se
                          guarda ni se envía a analítica.
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm geo-btn"
                        onClick={handleUseLocation}
                        disabled={geoStatus === 'locating'}
                      >
                        {geoStatus === 'locating' ? (
                          <>
                            <Loader2 size={15} className="spin" /> Ubicando…
                          </>
                        ) : (
                          <>
                            <MapPin size={15} /> Usar mi ubicación
                          </>
                        )}
                      </button>
                    </div>
                    {geoMessage && (
                      <p className={`geo-message geo-message--${geoStatus}`} role="status" aria-live="polite">
                        {geoMessage}
                      </p>
                    )}
                  <div className="form-grid">
                    <div className={`field ${errors.region ? 'has-error' : ''}`}>
                      <label htmlFor="checkout-region">Estado *</label>
                      <select
                        id="checkout-region"
                        name="region"
                        value={form.region}
                        onChange={(e) => updateField('region', e.target.value)}
                        aria-invalid={Boolean(errors.region)}
                      >
                        <option value="">Selecciona tu estado</option>
                        {REGIONS.map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>
                      {errors.region && <span className="field__error">{errors.region}</span>}
                    </div>
                    <div className={`field ${errors.comuna ? 'has-error' : ''}`}>
                      <label htmlFor="checkout-comuna">Municipio o alcaldía *</label>
                      <input
                        id="checkout-comuna"
                        name="comuna"
                        type="text"
                        autoComplete="address-level2"
                        placeholder="Ej. Centro"
                        value={form.comuna}
                        onChange={(e) => updateField('comuna', e.target.value)}
                        aria-invalid={Boolean(errors.comuna)}
                      />
                      {errors.comuna && <span className="field__error">{errors.comuna}</span>}
                    </div>
                    <div className={`field field--full ${errors.address ? 'has-error' : ''}`}>
                      <label htmlFor="checkout-address">Dirección *</label>
                      <input
                        id="checkout-address"
                        name="address"
                        type="text"
                        autoComplete="street-address"
                        placeholder="Calle, número, colonia, código postal"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        aria-invalid={Boolean(errors.address)}
                      />
                      {errors.address && <span className="field__error">{errors.address}</span>}
                    </div>
                  </div>
                  <p className="privacy-hint">
                    <ShieldCheck size={15} /> Tu dirección y ubicación se usan solo para coordinar la entrega. No se
                    envían a herramientas de analítica ni se comparten con terceros fuera de Mercado Pago, WhatsApp y el
                    servicio de despacho. <Link to="/politicas#privacidad">Política de privacidad</Link>.
                  </p>
                  </>
                ) : (
                  <div className="retiro-note">
                    <MapPin size={18} />
                    <p>
                      Te escribiremos por WhatsApp para acordar día, hora y punto de retiro. Tu pedido se prepara al
                      confirmar el pago.
                    </p>
                  </div>
                )}

                <div className="field field--full">
                  <label htmlFor="checkout-notes">
                    Notas para el taller <span className="field__optional">(opcional)</span>
                  </label>
                  <textarea
                    id="checkout-notes"
                    name="notes"
                    rows={3}
                    placeholder="Dedicatoria, horario de entrega, referencias de dirección o algún detalle especial."
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                  />
                </div>
              </section>

              <section className="form-card">
                <div className="form-card__head">
                  <span className="step-dot">3</span>
                  <div>
                    <h2>Pago</h2>
                    <p>Paga en línea o coordina tu pedido por WhatsApp.</p>
                  </div>
                </div>

                <div className="payment-method">
                  <span className="payment-method__logo">
                    {SITE.mpEnabled ? <CreditCard size={20} /> : <MessageCircle size={20} />}
                  </span>
                  <div>
                    <strong>{SITE.mpEnabled ? 'Mercado Pago' : 'Pedido por WhatsApp'}</strong>
                    <small>
                      {SITE.mpEnabled
                        ? 'Tarjetas de crédito, débito y hasta 6 cuotas · Pago protegido'
                        : 'Coordinamos transferencia o link de pago por WhatsApp.'}
                    </small>
                  </div>
                  <span className="payment-method__check">
                    <Check size={15} />
                  </span>
                </div>

                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="payment-total">
                  <span>{SITE.mpEnabled ? 'Total a pagar' : 'Total del pedido'}</span>
                  <strong>{formatPrice(total)}</strong>
                </div>

                {SITE.mpEnabled ? (
                  <>
                    <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="spin" /> Abriendo Mercado Pago…
                        </>
                      ) : (
                        <>
                          <Lock size={17} /> Pagar con Mercado Pago <ArrowRight size={18} />
                        </>
                      )}
                    </button>

                    <div className="payment-divider">
                      <span>o si prefieres</span>
                    </div>

                    <button
                      type="button"
                      className="btn btn--whatsapp btn--block btn--lg"
                      onClick={handleWhatsAppOrder}
                      disabled={submitting}
                    >
                      <MessageCircle size={18} /> Hacer pedido por WhatsApp
                    </button>

                    <p className="payment-note">
                      Al pagar con Mercado Pago serás redirigido a su sitio seguro. Si eliges WhatsApp, guardamos tu
                      pedido y abrimos la conversación con el resumen y el enlace a tu patrón.
                    </p>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn--whatsapp btn--block btn--lg"
                      onClick={handleWhatsAppOrder}
                      disabled={submitting}
                    >
                      <MessageCircle size={18} /> Hacer pedido por WhatsApp
                    </button>
                    <p className="payment-note">
                      Guardamos tu pedido y abrimos WhatsApp con el resumen y el enlace a tu patrón para coordinar el
                      pago y la entrega.
                    </p>
                  </>
                )}
              </section>
            </form>

            <aside className="checkout-summary" aria-label="Resumen de tu pedido">
              <div className="checkout-summary__card">
                <div className="checkout-summary__head">
                  <div>
                    <span className="eyebrow">Tu pedido</span>
                    <h2>
                      {cart.reduce((sum, item) => sum + item.qty, 0)} {cart.reduce((sum, item) => sum + item.qty, 0) === 1 ? 'pieza' : 'piezas'}
                    </h2>
                  </div>
                  <button type="button" className="text-btn" onClick={openCart}>
                    Editar bolsa
                  </button>
                </div>

                <ul className="checkout-items">
                  {cart.map((item) => (
                    <li key={item.id}>
                      <span className="checkout-items__thumb">
                        {item.kind === 'custom' && item.pattern ? (
                          <CandleScene container={item.pattern.container} figures={item.pattern.figures} />
                        ) : (
                          <img src={item.image} alt={item.name} loading="lazy" />
                        )}
                        <i>{item.qty}</i>
                      </span>
                      <div>
                        <strong>{item.name}</strong>
                        {item.summary && <small>{item.summary}</small>}
                        {item.variant && !item.summary && <small>{item.variant}</small>}
                      </div>
                      <span>{formatPrice(item.price * item.qty)}</span>
                    </li>
                  ))}
                </ul>

                <div className="checkout-totals">
                  <div>
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div>
                    <span>Envío</span>
                    <span>
                      {form.delivery === 'retiro'
                        ? 'Retiro coordinado'
                        : shipping === 0
                          ? 'Gratis'
                          : formatPrice(shipping)}
                    </span>
                  </div>
                  <div className="checkout-totals__total">
                    <span>Total</span>
                    <strong>{formatPrice(total)}</strong>
                  </div>
                </div>

                {form.delivery === 'despacho' && subtotal < SITE.freeShippingThreshold && (
                  <p className="checkout-summary__hint">
                    Te faltan {formatPrice(SITE.freeShippingThreshold - subtotal)} para obtener despacho gratis.
                  </p>
                )}

                <ul className="checkout-trust">
                  <li>
                    <ShieldCheck size={16} /> Pago protegido por Mercado Pago
                  </li>
                  <li>
                    <Truck size={16} /> Despacho gratis desde {formatPrice(SITE.freeShippingThreshold)}
                  </li>
                  <li>
                    <MessageCircle size={16} /> Soporte real por WhatsApp
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
