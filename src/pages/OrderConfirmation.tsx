import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MessageCircle,
  Package,
  Printer,
  XCircle,
} from 'lucide-react';
import { CandleScene } from '../components/CandleScene';
import { Seo } from '../components/Seo';
import { SITE } from '../config';
import { productById } from '../data/products';
import { formatPrice } from '../lib/format';
import {
  buildWhatsAppMessage,
  getOrder,
  orderItemSummary,
  type Order,
  type OrderStatus,
} from '../lib/orders';
import { track } from '../lib/analytics';
import { notify, openWhatsApp } from '../lib/whatsapp';

const STATUS_COPY: Record<OrderStatus, { label: string; tone: string }> = {
  pendiente: { label: 'Pago pendiente', tone: 'warn' },
  pagado: { label: 'Pago aprobado', tone: 'ok' },
  whatsapp: { label: 'Pedido por WhatsApp', tone: 'wa' },
  rechazado: { label: 'Pago rechazado', tone: 'bad' },
  cancelado: { label: 'Pedido cancelado', tone: 'bad' },
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(SITE.locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function headingFor(order: Order): { eyebrow: string; title: string; text: string } {
  if (order.channel === 'whatsapp') {
    return {
      eyebrow: 'Pedido guardado',
      title: 'Tu pedido está listo para WhatsApp',
      text: 'Abrimos la conversación con el resumen de tu compra y el enlace a tu patrón. Si la ventana no se abrió, pulsa el botón de abajo para enviarnos el mensaje y confirmar disponibilidad y entrega.',
    };
  }
  if (order.status === 'pagado') {
    return {
      eyebrow: 'Pago confirmado',
      title: '¡Gracias por tu pedido!',
      text: 'Recibimos tu pago correctamente. Prepararemos tus velas con calma y te contactaremos por WhatsApp para coordinar la entrega.',
    };
  }
  if (order.status === 'rechazado' || order.status === 'cancelado') {
    return {
      eyebrow: 'Pago no completado',
      title: 'Tu pedido no llegó a completarse',
      text: 'El pago no fue aprobado y no se realizó ningún cargo. Puedes intentarlo nuevamente o hacer tu pedido por WhatsApp; tus velas siguen reservadas en tu bolsa.',
    };
  }
  return {
    eyebrow: 'Estamos confirmando tu pago',
    title: 'Tu pedido quedó registrado',
    text: 'Mercado Pago todavía no nos confirma el pago. Si ya pagaste, en unos minutos se actualizará el estado; también puedes revisarlo o escribirnos por WhatsApp con tu número de pedido.',
  };
}

export function OrderConfirmation() {
  const { id = '' } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<Order | undefined>(() => getOrder(id));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrder(getOrder(id));
  }, [id]);

  const message = useMemo(() => (order ? buildWhatsAppMessage(order) : ''), [order]);

  if (!order) {
    return (
      <>
        <Seo title={`Pedido ${id}`} description="Detalle de tu pedido Maison Dao." path={`/pedido/${id}`} noindex />
        <section className="section">
          <div className="container empty-state">
            <span className="empty-state__icon">
              <Package size={26} />
            </span>
            <span className="eyebrow">Pedido {id}</span>
            <h1>Este pedido no está guardado en este dispositivo</h1>
            <p>
              Los pedidos se guardan en el navegador donde los creaste. Escríbenos por WhatsApp con tu número de pedido
              y con gusto te enviamos el detalle y el estado de tu compra.
            </p>
            <div className="empty-state__actions">
              <button
                type="button"
                className="btn btn--whatsapp"
                onClick={() => {
                  track('whatsapp_click', { location: 'order_missing', order_id: id });
                  openWhatsApp(`Hola Maison Dao, quiero consultar el estado de mi pedido ${id}.`);
                }}
              >
                <MessageCircle size={17} /> Consultar por WhatsApp
              </button>
              <Link to="/tienda" className="btn btn--ghost">
                Volver a la colección
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const status = STATUS_COPY[order.status];
  const heading = headingFor(order);
  const isWhatsApp = order.channel === 'whatsapp';
  const isPaid = order.status === 'pagado';
  const highlight = searchParams.get('canal') === 'whatsapp' || isWhatsApp;

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'order_confirmation', order_id: order.id, value: order.total, currency: order.currency });
    openWhatsApp(message);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      notify('Mensaje copiado', 'Pégalo en WhatsApp si prefieres enviarlo desde tu propia conversación.');
    } catch {
      notify('No se pudo copiar', 'Selecciona el texto del botón de WhatsApp para copiarlo manualmente.');
    }
  };

  return (
    <>
      <Seo
        title={`Pedido ${order.id}`}
        description="Gracias por tu compra en Maison Dao."
        path={`/pedido/${order.id}`}
        noindex
      />

      <section className="order-page">
        <div className="container order-page__container">
          <div className={`order-hero ${highlight ? 'order-hero--wa' : isPaid ? 'order-hero--ok' : ''}`}>
            <span className="order-hero__icon">
              {isPaid ? (
                <CheckCircle2 size={30} />
              ) : isWhatsApp || order.status === 'pendiente' ? (
                <Clock size={30} />
              ) : (
                <XCircle size={30} />
              )}
            </span>
            <span className="eyebrow">{heading.eyebrow}</span>
            <h1>{heading.title}</h1>
            <p>{heading.text}</p>
            <div className="order-hero__meta">
              <span>
                Pedido <strong>{order.id}</strong>
              </span>
              <span>{formatDateTime(order.createdAt)}</span>
              <span className={`status-badge status-badge--${status.tone}`}>{status.label}</span>
            </div>
          </div>

          <div className="order-layout">
            <div className="order-main">
              <section className="order-card">
                <h2>Tus velas</h2>
                <ul className="order-items">
                  {order.items.map((item) => {
                    const product = item.kind === 'product' ? productById(item.id) : undefined;
                    return (
                    <li key={item.id}>
                      <span className="order-items__thumb">
                        {item.kind === 'custom' && item.pattern ? (
                          <CandleScene container={item.pattern.container} figures={item.pattern.figures} />
                        ) : product ? (
                          <img src={product.image} alt={item.name} loading="lazy" />
                        ) : (
                          <Package size={22} />
                        )}
                        <i>{item.qty}</i>
                      </span>
                      <div className="order-items__body">
                        <strong>{item.name}</strong>
                        {item.kind === 'custom' && item.patternCode ? (
                          <>
                            <small>{orderItemSummary(item)}</small>
                            <Link
                              to={`/patron?d=${item.patternCode}&pedido=${order.id}`}
                              className="order-pattern-link"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Printer size={14} /> Ver hoja de taller de este diseño
                            </Link>
                          </>
                        ) : (
                          item.summary && <small>{item.summary}</small>
                        )}
                      </div>
                      <span className="order-items__price">{formatPrice(item.price * item.qty)}</span>
                    </li>
                    );
                  })}
                </ul>

                <div className="order-totals">
                  <div>
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  <div>
                    <span>Envío</span>
                    <span>
                      {order.shipping === 0
                        ? order.customer.delivery === 'retiro'
                          ? 'Retiro coordinado'
                          : 'Gratis'
                        : formatPrice(order.shipping)}
                    </span>
                  </div>
                  <div className="order-totals__total">
                    <span>Total</span>
                    <strong>{formatPrice(order.total)}</strong>
                  </div>
                </div>
              </section>

              <section className="order-card">
                <h2>Datos de entrega</h2>
                <dl className="order-data">
                  <div>
                    <dt>Nombre</dt>
                    <dd>{order.customer.name}</dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>{order.customer.phone}</dd>
                  </div>
                  {order.customer.email && (
                    <div>
                      <dt>Correo</dt>
                      <dd>{order.customer.email}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Entrega</dt>
                    <dd>
                      {order.customer.delivery === 'retiro'
                        ? 'Retiro coordinado por WhatsApp'
                        : `${order.customer.address}, ${order.customer.comuna}, ${order.customer.region}`}
                    </dd>
                  </div>
                  {order.customer.notes && (
                    <div>
                      <dt>Notas</dt>
                      <dd>{order.customer.notes}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Medio de pago</dt>
                    <dd>
                      {isWhatsApp ? (
                        'Pedido por WhatsApp (a coordinar)'
                      ) : (
                        <span>
                          <CreditCard size={14} /> Mercado Pago
                          {order.paymentId ? ` · Operación ${order.paymentId}` : ''}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            <aside className="order-side">
              <div className="order-card order-card--action">
                <h2>{isWhatsApp ? 'Envía tu pedido por WhatsApp' : '¿Necesitas ayuda con tu pedido?'}</h2>
                <p>
                  {isWhatsApp
                    ? 'Este es el mensaje con tu pedido y tu patrón. Envíalo para que confirmemos disponibilidad, entrega y forma de pago.'
                    : 'Escríbenos y te ayudamos con entregas, personalizaciones o cualquier duda sobre tu compra.'}
                </p>
                <button type="button" className="btn btn--whatsapp btn--block btn--lg" onClick={handleWhatsApp}>
                  <MessageCircle size={18} /> {isWhatsApp ? 'Abrir WhatsApp con mi pedido' : 'Escribir por WhatsApp'}
                </button>
                {isWhatsApp && (
                  <button type="button" className="btn btn--ghost btn--block" onClick={handleCopy}>
                    {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Mensaje copiado' : 'Copiar mensaje'}
                  </button>
                )}
                {!isWhatsApp && order.status === 'pendiente' && (
                  <Link to={`/pago/pendiente?pedido=${order.id}`} className="btn btn--ghost btn--block">
                    Revisar estado del pago <ArrowRight size={16} />
                  </Link>
                )}
                {(order.status === 'rechazado' || order.status === 'cancelado') && (
                  <Link to="/checkout" className="btn btn--primary btn--block">
                    Intentar pagar de nuevo <ArrowRight size={16} />
                  </Link>
                )}
                {isWhatsApp && (
                  <pre className="order-message" aria-label="Mensaje para WhatsApp">
                    {message}
                  </pre>
                )}
              </div>

              <div className="order-card order-card--soft">
                <h2>¿Qué sigue?</h2>
                <ol className="order-next">
                  <li>
                    <span>1</span>
                    {isWhatsApp
                      ? 'Nos envías el mensaje y confirmamos disponibilidad y entrega.'
                      : 'Confirmamos tu pago y preparamos el pedido.'}
                  </li>
                  <li>
                    <span>2</span> Vertemos y terminamos tus velas a mano, siguiendo tu patrón si es personalizado.
                  </li>
                  <li>
                    <span>3</span> Te avisamos por WhatsApp para coordinar despacho o retiro.
                  </li>
                </ol>
                <Link to="/tienda" className="text-link">
                  Seguir explorando la colección <ArrowRight size={15} />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
