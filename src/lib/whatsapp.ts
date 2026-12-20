import { WHATSAPP } from '../config';

export function getWhatsAppUrl(message: string, phone = WHATSAPP.number): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function notify(title: string, text: string) {
  window.dispatchEvent(new CustomEvent('md:notice', { detail: { title, text } }));
}

/**
 * Abre WhatsApp Business con un mensaje precargado. Si el número aún no está
 * configurado, muestra un aviso en vez de abrir un enlace inválido.
 */
export function openWhatsApp(message: string): boolean {
  if (!WHATSAPP.configured) {
    notify(
      'WhatsApp Business por conectar',
      'Agrega tu número real en la variable VITE_WHATSAPP_NUMBER y vuelve a publicar. Mientras tanto, este es el mensaje que se enviaría: ' +
        message.slice(0, 280) +
        (message.length > 280 ? '…' : ''),
    );
    return false;
  }
  window.open(getWhatsAppUrl(message), '_blank', 'noopener,noreferrer');
  return true;
}

export function whatsappUrlOrNotice(message: string): string | null {
  if (!WHATSAPP.configured) {
    notify(
      'WhatsApp Business por conectar',
      'Agrega tu número real en la variable VITE_WHATSAPP_NUMBER y vuelve a publicar para activar los pedidos por WhatsApp.',
    );
    return null;
  }
  return getWhatsAppUrl(message);
}
