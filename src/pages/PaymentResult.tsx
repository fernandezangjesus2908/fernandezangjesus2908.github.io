import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MessageCircle,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Seo } from '../components/Seo';
import { SITE, STORAGE_KEYS } from '../config';
import { useStore } from '../context/StoreContext';
import { track, trackPurchaseOnce } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { getOrder, saveOrder, updateOrder, type Order } from '../lib/orders';
import { openWhatsApp } from '../lib/whatsapp';
import { NotFound } from './NotFound';

type BackStatus = 'exito' | 'pendiente' | 'error';
type Phase = 'loading' | 'approved' | 'pending' | 'rejected' | 'error' | 'unverified';

interface PaymentInfo {
  id: number | string;
  status: string;
  status_detail?: string;
  external_reference?: string | null;
  transaction_amount?: number;
  currency_id?: string;
  payment_method_id?: string;
  date_approved?: string | null;
}

interface StatusResponse {
  ok?: boolean;
  code?: string;
  message?: string;
  payment?: PaymentInfo;
}

function readPendingCheckout(): { orderId?: string; mpOrderId?: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pendingCheckout);
    return raw ? (JSON.parse(raw) as { orderId?: string; mpOrderId?: string }) : null;
  } catch {
    return null;
  }
}

function clearPendingCheckout() {
  try {
    localStorage.removeItem(STORAGE_KEYS.pendingCheckout);
  } catch {
    /* ignorar */
  }
}

const STATUS_ORDER_LABEL: Record<string, string> = {
  pendiente: 'Pago pendiente',
  pagado: 'Pago aprobado',
  whatsapp: 'Pedido por WhatsApp',
  rechazado: 'Pago rechazado',
  cancelado: 'Pedido cancelado',
};

const STATUS_TONE: Record<string, string> = {
  pendiente: 'warn',
  pagado: 'ok',
  whatsapp: 'wa',
  rechazado: 'bad',
  cancelado: 'bad',
};

export function PaymentResult() {
  const { status: statusParam } = useParams<{ status: string }>();
  const [searchParams] = useSearchParams();
  const { clearCart } = useStore();

  const backStatus: BackStatus | null =
    statusParam === 'exito' || statusParam === 'pendiente' || statusParam === 'error' ? statusParam : null;

  const pedidoParam = searchParams.get('pedido') || '';
  const externalRefParam = searchParams.get('external_reference') || '';
  const orderIdParam = searchParams.get('order_id') || '';
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id') || '';
  const pendingRef = useRef<{ orderId?: string; mpOrderId?: string } | null>(readPendingCheckout());
  const orderId = pedidoParam || externalRefParam || pendingRef.current?.orderId || '';
  // La API de Orders redirige con order_id; si no viene en la URL usamos el guardado al crear el pago.
  const mpOrderId = orderIdParam || pendingRef.current?.mpOrderId || '';
  const lookupQuery = mpOrderId
    ? `order_id=${encodeURIComponent(mpOrderId)}`
    : paymentId
      ? `payment_id=${encodeURIComponent(paymentId)}`
      : '';

  const [phase, setPhase] = useState<Phase>('loading');
  const [order, setOrder] = useState<Order | undefined>(undefined);
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [detail, setDetail] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [lastChecked, setLastChecked] = useState('');

  useEffect(() => {
    if (!backStatus) return;
    let cancelled = false;

    const run = async () => {
      setPhase('loading');
      const localOrder = orderId ? getOrder(orderId) : undefined;
      setOrder(localOrder);

      const finishApproved = (current: Order) => {
        const updated = updateOrder(current.id, { status: 'pagado' }) ?? { ...current, status: 'pagado' as const };
        if (localOrder) {
          saveOrder(updated);
          setOrder(updated);
          clearCart();
          trackPurchaseOnce(updated);
          clearPendingCheckout();
        }
        setLastChecked(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
        setPhase('approved');
      };

      // Si el pedido ya estaba pagado (por ejemplo, el webhook se adelantó), no volvemos a verificar.
      if (localOrder?.status === 'pagado') {
        finishApproved(localOrder);
        return;
      }

      if (!lookupQuery) {
        if (!cancelled) {
          setLastChecked(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
          if (backStatus === 'pendiente') {
            setDetail('Mercado Pago aún está procesando la operación. Te avisaremos por WhatsApp cuando se confirme.');
            setPhase('pending');
          } else if (backStatus === 'exito') {
            setDetail(
              'Mercado Pago nos indicó que el pago fue aprobado, pero no recibimos el identificador de la operación para verificarlo automáticamente. Escríbenos por WhatsApp para confirmarlo y liberar tu pedido.',
            );
            setPhase('unverified');
          } else {
            setDetail('El pago no se completó o fue cancelado antes de finalizar. No se realizó ningún cargo.');
            setPhase('error');
          }
        }
        return;
      }

      try {
        const response = await fetch(`${SITE.apiBase}/api/mp/status?${lookupQuery}`);
        let data: StatusResponse | null = null;
        try {
          data = (await response.json()) as StatusResponse;
        } catch {
          data = null;
        }
        if (cancelled) return;

        if (!response.ok || !data?.ok || !data.payment) {
          const notConfigured = response.status === 503 && data?.code === 'mp_not_configured';
          setLastChecked(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
          if (notConfigured) {
            if (backStatus === 'exito') {
              setDetail(
                'La verificación automática con Mercado Pago no está disponible en este momento (la cuenta aún no está conectada en el servidor). Si ya realizaste el pago, escríbenos por WhatsApp con tu número de pedido para confirmarlo.',
              );
              setPhase('unverified');
            } else if (backStatus === 'pendiente') {
              setDetail('Mercado Pago aún está procesando la operación. Te avisaremos por WhatsApp cuando se confirme.');
              setPhase('pending');
            } else {
              setDetail('El pago no se completó o fue cancelado antes de finalizar. No se realizó ningún cargo.');
              setPhase('error');
            }
            return;
          }
          setDetail(data?.message || 'No pudimos consultar el estado del pago. Inténtalo nuevamente en unos segundos.');
          setPhase(backStatus === 'exito' ? 'unverified' : backStatus === 'pendiente' ? 'pending' : 'error');
          return;
        }

        const info = data.payment;
        setPayment(info);
        const local = (orderId ? getOrder(orderId) : undefined) ?? (info.external_reference ? getOrder(info.external_reference) : undefined);
        if (local) setOrder(local);
        setLastChecked(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));

        const referenceMatches =
          !orderId || !info.external_reference || info.external_reference === orderId || info.external_reference === local?.id;
        const localMatches = !local || !info.external_reference || info.external_reference === local.id;

        if (info.status === 'approved') {
          if (!referenceMatches || !localMatches) {
            setDetail('El pago verificado pertenece a un pedido distinto. Escríbenos por WhatsApp para revisarlo.');
            setPhase('unverified');
            return;
          }
          if (local) {
            const updated: Order = { ...local, status: 'pagado', paymentId: String(info.id) };
            saveOrder(updated);
            setOrder(updated);
            clearCart();
            trackPurchaseOnce(updated);
            clearPendingCheckout();
          }
          setPhase('approved');
          return;
        }

        if (info.status === 'pending' || info.status === 'in_process' || info.status === 'authorized') {
          if (local) {
            const updated = updateOrder(local.id, { paymentId: String(info.id) });
            if (updated) setOrder(updated);
          }
          setDetail('Mercado Pago todavía está procesando el pago (algunos medios de pago demoran unos minutos). Pulsa «Actualizar estado» en unos instantes.');
          setPhase('pending');
          return;
        }

        if (info.status === 'rejected' || info.status === 'cancelled') {
          if (local) {
            const updated = updateOrder(local.id, { status: 'rechazado', paymentId: String(info.id) });
            if (updated) setOrder(updated);
          }
          setDetail(
            info.status_detail
              ? `Mercado Pago rechazó la operación (${info.status_detail}). No se realizó ningún cargo; puedes intentarlo con otro medio de pago.`
              : 'El pago fue rechazado o cancelado. No se realizó ningún cargo; puedes intentarlo nuevamente.',
          );
          setPhase('rejected');
          return;
        }

        setDetail(`El pago quedó en estado «${info.status}». Escríbenos por WhatsApp para revisarlo contigo.`);
        setPhase('unverified');
      } catch {
        if (cancelled) return;
        setLastChecked(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
        setDetail('No pudimos conectar con la verificación de pagos. Revisa tu conexión y pulsa «Actualizar estado».');
        setPhase(backStatus === 'exito' ? 'unverified' : backStatus === 'pendiente' ? 'pending' : 'error');
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
    // Se re-ejecuta al pulsar «Actualizar estado».
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, backStatus, paymentId, orderIdParam, pedidoParam, externalRefParam]);

  if (!backStatus) return <NotFound />;

  const handleWhatsApp = () => {
    const parts = ['Hola Maison Dao, quiero consultar por mi pago.'];
    if (order?.id || orderId) parts.push(`Pedido: ${order?.id || orderId}.`);
    if (payment?.id || mpOrderId || paymentId) parts.push(`Operación: ${payment?.id || mpOrderId || paymentId}.`);
    track('whatsapp_click', { location: 'payment_result', order_id: order?.id || orderId, status: phase });
    openWhatsApp(parts.join(' '));
  };

  const heading: Record<Phase, { eyebrow: string; title: string; text: string; tone: string }> = {
    loading: {
      eyebrow: 'Pago con Mercado Pago',
      title: 'Verificando tu pago…',
      text: 'Estamos confirmando la operación con Mercado Pago. No cierres esta ventana.',
      tone: 'loading',
    },
    approved: {
      eyebrow: 'Pago confirmado',
      title: '¡Pago aprobado! Gracias por tu compra.',
      text: 'Tu pedido quedó confirmado. Muy pronto te escribiremos por WhatsApp para coordinar la entrega.',
      tone: 'ok',
    },
    pending: {
      eyebrow: 'Pago en proceso',
      title: 'Tu pago está pendiente de confirmación',
      text: detail || 'Mercado Pago aún está procesando la operación.',
      tone: 'warn',
    },
    rejected: {
      eyebrow: 'Pago no aprobado',
      title: 'El pago no fue aprobado',
      text: detail || 'No se realizó ningún cargo. Puedes intentarlo nuevamente con otro medio de pago.',
      tone: 'bad',
    },
    error: {
      eyebrow: 'Pago no completado',
      title: 'No pudimos completar el pago',
      text: detail || 'No se realizó ningún cargo. Puedes volver al checkout e intentarlo otra vez.',
      tone: 'bad',
    },
    unverified: {
      eyebrow: 'Verificación pendiente',
      title: 'Recibimos tu regreso de Mercado Pago',
      text: detail || 'Todavía no pudimos confirmar el pago automáticamente. Escríbenos por WhatsApp para ayudarte.',
      tone: 'warn',
    },
  };

  const copy = heading[phase];
  const icon =
    phase === 'loading' ? (
      <Loader2 size={30} className="spin" />
    ) : phase === 'approved' ? (
      <CheckCircle2 size={30} />
    ) : phase === 'pending' || phase === 'unverified' ? (
      <Clock size={30} />
    ) : phase === 'rejected' || phase === 'error' ? (
      <XCircle size={30} />
    ) : (
      <Info size={30} />
    );

  const displayOrderId = order?.id || orderId;
  const orderTotal = order?.total ?? (typeof payment?.transaction_amount === 'number' ? payment.transaction_amount : undefined);

  return (
    <>
      <Seo
        title="Estado de tu pago"
        description="Verificamos tu pago de Mercado Pago de forma segura."
        path={`/pago/${backStatus}`}
        noindex
      />

      <section className="payment-result-page">
        <div className="container payment-result-page__container">
          <div className={`payment-result payment-result--${copy.tone}`}>
            <span className="payment-result__icon">{icon}</span>
            <span className="eyebrow">{copy.eyebrow}</span>
            <h1>{copy.title}</h1>
            <p>{copy.text}</p>

            {(displayOrderId || payment) && (
              <div className="payment-result__facts">
                {displayOrderId && (
                  <div>
                    <span>Pedido</span>
                    <strong>{displayOrderId}</strong>
                  </div>
                )}
                {payment && (
                  <div>
                    <span>Operación</span>
                    <strong>{payment.id}</strong>
                  </div>
                )}
                {orderTotal !== undefined && (
                  <div>
                    <span>Monto</span>
                    <strong>{formatPrice(orderTotal)}</strong>
                  </div>
                )}
                {payment && (
                  <div>
                    <span>Estado Mercado Pago</span>
                    <strong>{payment.status}</strong>
                  </div>
                )}
              </div>
            )}

            {order && (
              <div className="payment-result__order">
                <div>
                  <span className={`status-badge status-badge--${STATUS_TONE[order.status] || 'warn'}`}>
                    {STATUS_ORDER_LABEL[order.status] || order.status}
                  </span>
                  <span>
                    {order.items.reduce((sum, item) => sum + item.qty, 0)}{' '}
                    {order.items.reduce((sum, item) => sum + item.qty, 0) === 1 ? 'pieza' : 'piezas'} ·{' '}
                    {order.customer.delivery === 'retiro' ? 'Retiro coordinado' : `${order.customer.comuna}, ${order.customer.region}`}
                  </span>
                </div>
                <Link to={`/pedido/${order.id}`} className="text-link">
                  Ver detalle del pedido <ArrowRight size={15} />
                </Link>
              </div>
            )}

            {lastChecked && phase !== 'loading' && (
              <small className="payment-result__checked">Última verificación: {lastChecked} h</small>
            )}

            <div className="payment-result__actions">
              {phase === 'approved' && (
                <>
                  {displayOrderId && getOrder(displayOrderId) ? (
                    <Link to={`/pedido/${displayOrderId}`} className="btn btn--primary btn--lg">
                      Ver mi pedido <ArrowRight size={18} />
                    </Link>
                  ) : (
                    <Link to="/tienda" className="btn btn--primary btn--lg">
                      Seguir comprando <ArrowRight size={18} />
                    </Link>
                  )}
                  <Link to="/tienda" className="btn btn--ghost btn--lg">
                    Volver a la colección
                  </Link>
                </>
              )}

              {(phase === 'pending' || phase === 'unverified' || phase === 'loading') && (
                <>
                  {phase !== 'loading' && (
                    <button type="button" className="btn btn--primary btn--lg" onClick={() => setAttempt((a) => a + 1)}>
                      <RefreshCw size={17} /> Actualizar estado
                    </button>
                  )}
                  {phase !== 'loading' && (
                    <button type="button" className="btn btn--whatsapp btn--lg" onClick={handleWhatsApp}>
                      <MessageCircle size={18} /> Escribir por WhatsApp
                    </button>
                  )}
                </>
              )}

              {(phase === 'rejected' || phase === 'error') && (
                <>
                  <Link to="/checkout" className="btn btn--primary btn--lg">
                    Volver a intentar el pago <ArrowRight size={18} />
                  </Link>
                  <button type="button" className="btn btn--whatsapp btn--lg" onClick={handleWhatsApp}>
                    <MessageCircle size={18} /> Pedir ayuda por WhatsApp
                  </button>
                </>
              )}

              {(phase === 'rejected' || phase === 'error' || phase === 'unverified') && (
                <Link to="/tienda" className="btn btn--ghost btn--lg">
                  Volver a la colección
                </Link>
              )}
            </div>

            <p className="payment-result__note">
              ¿Dudas con tu pago? Escríbenos por WhatsApp indicando tu número de pedido.{' '}
              {displayOrderId ? `Pedido ${displayOrderId}.` : ''}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
