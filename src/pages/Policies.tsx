import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react';
import { Seo } from '../components/Seo';
import { SITE } from '../config';
import { track } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { openWhatsApp } from '../lib/whatsapp';

const INDEX = [
  { id: 'envios', label: 'Envíos y entregas' },
  { id: 'cuidados', label: 'Cuidados de la vela' },
  { id: 'cambios', label: 'Cambios y devoluciones' },
  { id: 'privacidad', label: 'Privacidad y cookies' },
  { id: 'terminos', label: 'Términos de compra' },
  { id: 'faq', label: 'Preguntas frecuentes' },
];

export function Policies() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const handleWhatsApp = () => {
    track('whatsapp_click', { location: 'policies' });
    openWhatsApp('Hola Maison Dao, tengo una consulta sobre sus políticas o mi pedido.');
  };

  const openConsent = () => window.dispatchEvent(new CustomEvent('md:open-consent'));

  return (
    <>
      <Seo
        title="Políticas, envíos y privacidad"
        description="Información sobre envíos, cuidados de las velas, cambios y devoluciones, privacidad, cookies y preguntas frecuentes de Maison Dao."
        path="/politicas"
      />

      <section className="page-hero page-hero--policies">
        <div className="container page-hero__inner">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Información útil
            </span>
            <h1>
              Políticas y <em>buena letra chica</em>
            </h1>
            <p>
              Queremos que comprar en Maison Dao sea tan tranquilo como encender una vela. Aquí encuentras todo sobre
              envíos, cuidados, cambios, privacidad y tus derechos como consumidor.
            </p>
          </div>
          <div className="page-hero__note">
            <ShieldCheck size={18} />
            <span>
              Última actualización: diciembre de 2026 · Ley Federal de Protección al Consumidor (PROFECO) y Ley
              Federal de Protección de Datos Personales en Posesión de los Particulares (México).
            </span>
          </div>
        </div>
      </section>

      <section className="section section--policies">
        <div className="container policies-layout">
          <aside className="policies-nav" aria-label="Índice de políticas">
            <span className="eyebrow">En esta página</span>
            <nav>
              {INDEX.map((item) => (
                <a key={item.id} href={`#${item.id}`}>
                  {item.label}
                </a>
              ))}
            </nav>
            <button type="button" className="btn btn--whatsapp btn--block btn--sm" onClick={handleWhatsApp}>
              <MessageCircle size={16} /> ¿Dudas? Escríbenos
            </button>
          </aside>

          <div className="policies-content">
            <section id="envios" className="policy-section">
              <span className="eyebrow">01</span>
              <h2>Envíos y entregas</h2>
              <p>
                Preparamos cada pedido a mano en nuestro taller y lo protegemos con papel de seda y caja de regalo para
                que llegue impecable. El plazo de preparación es de 1 a 2 días hábiles; el despacho toma entre 2 y 5
                días hábiles adicionales según el estado y el código postal.
              </p>
              <ul>
                <li>
                  <strong>Despacho a domicilio:</strong> {formatPrice(SITE.shippingCost)} en todo México.{' '}
                  <strong>Gratis</strong> en compras desde {formatPrice(SITE.freeShippingThreshold)}.
                </li>
                <li>
                  <strong>Retiro coordinado:</strong> sin costo. Acordamos día, hora y punto de encuentro por WhatsApp
                  una vez confirmado el pedido.
                </li>
                <li>
                  <strong>Zonas extendidas, penínsulas o localidades de difícil acceso:</strong> el plazo puede extenderse algunos días. Te avisamos por
                  WhatsApp antes de despachar si hay algún ajuste de costo o tiempo.
                </li>
                <li>
                  <strong>Seguimiento:</strong> te enviamos el número de seguimiento y el estado del pedido por
                  WhatsApp al correo que nos hayas indicado.
                </li>
                <li>
                  <strong>Pedidos personalizados:</strong> al ser fabricados según tu patrón, requieren 2 a 4 días
                  hábiles adicionales de producción.
                </li>
              </ul>
            </section>

            <section id="cuidados" className="policy-section">
              <span className="eyebrow">02</span>
              <h2>Cuidados de la vela</h2>
              <p>
                Nuestras velas son de cera vegetal de soya y tienen figuras decorativas esculpidas a mano. Con unos
                cuidados simples lucen hermosas y se disfrutan por mucho más tiempo.
              </p>
              <ul>
                <li>Antes de encender, recorta la mecha a unos 5 mm y retira lazos, papel de seda o elementos decorativos no inflamables.</li>
                <li>Enciende siempre sobre una superficie plana, resistente al calor y lejos de corrientes de aire, cortinas, niños y mascotas.</li>
                <li>No dejes la vela encendida sin supervisión ni por más de 2 horas seguidas. Espera a que el vidrio se enfríe antes de volver a encenderla.</li>
                <li>Las figuras decorativas están hechas para derretirse lentamente con el uso; si quieres conservarlas intactas, usa tu vela como pieza decorativa.</li>
                <li>No muevas la vela mientras la cera esté líquida y nunca la apagues con agua: usa un apagavelas o sopla con suavidad.</li>
                <li>Cuando quede cerca de 1 cm de cera, retírala y reutiliza el recipiente de vidrio como florero, porta pinceles o portajoyas.</li>
              </ul>
            </section>

            <section id="cambios" className="policy-section">
              <span className="eyebrow">03</span>
              <h2>Cambios y devoluciones</h2>
              <p>
                Si tu producto llegó con algún daño o no corresponde a lo que pediste, escríbenos dentro de las primeras
                48 horas de recibido, adjuntando fotos del producto y del embalaje. Lo repondremos o te devolveremos el
                monto pagado.
              </p>
              <ul>
                <li>
                  <strong>Derecho de revocación:</strong> conforme al artículo 56 de la Ley Federal de Protección al Consumidor
                  (LFPC), en compras a distancia puedes ejercerlo dentro de 5 días hábiles contados desde la recepción,
                  siempre que el producto no haya sido usado, encendido ni dañado y conserve su embalaje original. Los
                  costos de devolución son del comprador.
                </li>
                <li>
                  <strong>Productos personalizados:</strong> los arreglos diseñados a medida según el patrón del cliente
                  no están sujetos al derecho de revocación (art. 57 de la LFPC), salvo que presenten defectos de
                  fabricación o no coincidan con el diseño aprobado.
                </li>
                <li>
                  <strong>Reembolsos:</strong> se realizan por el mismo medio de pago dentro de 10 días hábiles desde la
                  recepción y revisión del producto.
                </li>
                <li>
                  <strong>Excepciones:</strong> no se aceptan cambios de velas encendidas, con mecha quemada o dañadas
                  por mal uso. Para cualquier reclamación puedes acudir a la Procuraduría Federal del Consumidor
                  (PROFECO).
                </li>
              </ul>
            </section>

            <section id="privacidad" className="policy-section">
              <span className="eyebrow">04</span>
              <h2>Privacidad y cookies</h2>
              <p>
                El responsable del tratamiento de tus datos es {SITE.name}. Usamos tu información únicamente para
                gestionar tu pedido, coordinar la entrega, responder consultas y —solo si lo autorizas— medir y mejorar
                nuestra tienda y mostrar publicidad.
              </p>
              <h3>Datos que tratamos</h3>
              <ul>
                <li>
                  <strong>Pedido y entrega:</strong> nombre, teléfono/WhatsApp, correo electrónico (opcional), dirección,
                  municipio o alcaldía, estado, código postal y notas que nos dejes.
                </li>
                <li>
                  <strong>Pedido y pago:</strong> detalle de productos, montos y estado del pago. Los datos de tu tarjeta
                  son procesados directamente por Mercado Pago; nosotros no los vemos ni almacenamos.
                </li>
                <li>
                  <strong>Navegación (con consentimiento):</strong> páginas vistas, eventos de compra, origen de campaña
                  (UTM, gclid, fbclid) y datos técnicos del dispositivo.
                </li>
              </ul>
              <h3>Cookies y tecnologías similares</h3>
              <p>
                Las cookies esenciales permiten que funcionen el carrito, el diseñador y el proceso de compra. Las
                cookies analíticas (Google Analytics 4 / Google Tag Manager), publicitarias (Google AdSense) y de
                marketing (Meta Pixel) solo se activan cuando las aceptas. Puedes cambiar tu elección en cualquier
                momento.
              </p>
              <p>
                <button type="button" className="btn btn--ghost btn--sm" onClick={openConsent}>
                  Abrir preferencias de cookies
                </button>
              </p>
              <h3>Con quién compartimos datos</h3>
              <ul>
                <li>Mercado Pago (procesamiento de pagos y prevención de fraude).</li>
                <li>WhatsApp / Meta (comunicación de pedidos y atención).</li>
                <li>Google (analítica y publicidad, solo con tu consentimiento).</li>
                <li>Proveedor de alojamiento web y correo transaccional.</li>
              </ul>
              <h3>Tus derechos</h3>
              <p>
                Puedes ejercer tus derechos ARCO (acceso, rectificación, cancelación y oposición), solicitar la portabilidad
                de tus datos o revocar tu consentimiento escribiendo a <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
                Responderemos dentro de los plazos legales. También puedes presentar una solicitud o reclamación ante la
                autoridad mexicana competente en materia de protección de datos personales.
              </p>
            </section>

            <section id="terminos" className="policy-section">
              <span className="eyebrow">05</span>
              <h2>Términos de compra</h2>
              <ul>
                <li>Los precios se expresan en pesos mexicanos ({SITE.currency}) e incluyen IVA. Pueden cambiar sin aviso; el precio válido es el vigente al momento de confirmar el pedido.</li>
                <li>Las fotografías son referenciales. Al ser piezas hechas a mano, pueden existir leves variaciones de tono, relieve o tamaño entre una unidad y otra.</li>
                <li>La disponibilidad se confirma al momento de preparar el pedido. Si una pieza no está disponible, te contactaremos por WhatsApp para ofrecerte una alternativa o devolverte el pago.</li>
                <li>El pedido se considera aceptado cuando recibimos el pago o cuando confirmamos por WhatsApp su disponibilidad y condiciones de entrega.</li>
                <li>El uso de este sitio implica la aceptación de estas políticas. Nos reservamos el derecho de actualizarlas; publicaremos la fecha de la última modificación.</li>
              </ul>
            </section>

            <section id="faq" className="policy-section">
              <span className="eyebrow">06</span>
              <h2>Preguntas frecuentes</h2>
              <div className="faq-list">
                <details>
                  <summary>¿Cómo sé que mi diseño personalizado quedará igual?</summary>
                  <p>
                    Al agregar tu diseño a la bolsa generamos un patrón con el recipiente, cada figura, su color, posición
                    y giro. Ese patrón viaja con tu pedido y el taller lo abre en una hoja de armado para replicarlo
                    exactamente como lo dejaste. Puedes verlo antes de comprar con «Ver hoja de taller».
                  </p>
                </details>
                <details>
                  <summary>¿Puedo cambiar colores o figuras de un arreglo de la colección?</summary>
                  <p>
                    Sí. En la ficha de cada producto elige «Personalizar colores» o abre el diseñador y parte de esa
                    inspiración para cambiar figuras, tonos, posiciones y recipiente.
                  </p>
                </details>
                <details>
                  <summary>¿Qué medios de pago aceptan?</summary>
                  <p>
                    Pagos en línea con Mercado Pago México (tarjetas de crédito, débito y meses sin intereses, según disponibilidad)
                    y pedidos coordinados por WhatsApp. En ambos casos recibirás un número de pedido.
                  </p>
                </details>
                <details>
                  <summary>¿Las figuras se derriten cuando enciendo la vela?</summary>
                  <p>
                    Las figuras son de cera, por lo que se van fundiendo lentamente junto con la vela para liberar el
                    aroma. Si prefieres conservarlas como recuerdo, puedes usar tu arreglo como pieza decorativa.
                  </p>
                </details>
                <details>
                  <summary>¿Hacen pedidos para empresas, matrimonios o mayoristas?</summary>
                  <p>
                    ¡Sí! Escríbenos por WhatsApp con la cantidad aproximada, colores de tu marca o evento y fecha de
                    entrega; preparamos una cotización a medida.
                  </p>
                </details>
                <details>
                  <summary>¿Puedo retirar mi pedido en persona?</summary>
                  <p>
                    Claro. En el checkout elige «Retiro coordinado» y te escribiremos por WhatsApp para acordar día, hora
                    y punto de retiro sin costo.
                  </p>
                </details>
              </div>
            </section>

            <div className="policies-cta">
              <div>
                <h2>¿Te quedó alguna duda?</h2>
                <p>Escríbenos y una persona real del taller te responderá.</p>
              </div>
              <div className="policies-cta__actions">
                <button type="button" className="btn btn--whatsapp" onClick={handleWhatsApp}>
                  <MessageCircle size={17} /> WhatsApp
                </button>
                <Link to="/tienda" className="btn btn--ghost">
                  Ir a la colección <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
