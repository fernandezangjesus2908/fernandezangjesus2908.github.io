import { ArrowUpRight } from 'lucide-react';
import type { Product } from '../data/products';
import { formatPrice } from '../lib/format';

interface Props {
  product: Product;
  onQuickView: (product: Product) => void;
  featured?: boolean;
}

export function ProductCard({ product, onQuickView, featured = false }: Props) {
  return (
    <article className={`product-card ${featured ? 'product-card--featured' : ''}`}>
      <button
        type="button"
        className="product-card__media"
        onClick={() => onQuickView(product)}
        aria-label={`Ver ${product.name} en detalle`}
      >
        <img src={product.image} alt={`${product.name} — vela artesanal Maison Dao`} loading="lazy" width={900} height={900} />
        {product.badge && <span className="product-card__badge">{product.badge}</span>}
        <span className="product-card__peek">
          Ver detalle <ArrowUpRight size={15} />
        </span>
      </button>
      <div className="product-card__body">
        <div className="product-card__heading">
          <h3>{product.name}</h3>
          <strong>{formatPrice(product.price)}</strong>
        </div>
        <p>{product.shortDescription}</p>
        <button type="button" className="product-card__cta" onClick={() => onQuickView(product)}>
          Elegir este arreglo <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}
