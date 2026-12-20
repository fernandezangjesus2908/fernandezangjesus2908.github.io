import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface Notice {
  id: number;
  title: string;
  text: string;
}

let noticeCounter = 0;

/** Muestra avisos importantes (por ejemplo, integraciones aún no configuradas) en cola. */
export function NoticeHost() {
  const [queue, setQueue] = useState<Notice[]>([]);
  const current = queue[0];

  useEffect(() => {
    const onNotice = (event: Event) => {
      const detail = (event as CustomEvent<{ title?: string; text?: string }>).detail;
      if (!detail?.title) return;
      noticeCounter += 1;
      setQueue((q) => [...q, { id: noticeCounter, title: detail.title || '', text: detail.text || '' }]);
    };
    window.addEventListener('md:notice', onNotice);
    return () => window.removeEventListener('md:notice', onNotice);
  }, []);

  useEffect(() => {
    if (!current) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQueue((q) => q.slice(1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current]);

  if (!current) return null;

  const dismiss = () => setQueue((q) => q.slice(1));

  return (
    <div className="modal-backdrop notice-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
      <div className="notice-card" role="alertdialog" aria-modal="true" aria-labelledby="notice-title">
        <div className="notice-card__head">
          <span className="eyebrow">Maison Dao · Aviso</span>
          <button type="button" className="icon-btn" onClick={dismiss} aria-label="Cerrar aviso">
            <X size={18} />
          </button>
        </div>
        <h2 id="notice-title">{current.title}</h2>
        <p>{current.text}</p>
        <div className="notice-card__actions">
          {queue.length > 1 && <span className="notice-card__count">1 de {queue.length} avisos</span>}
          <button type="button" className="btn btn--primary btn--sm" onClick={dismiss}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
