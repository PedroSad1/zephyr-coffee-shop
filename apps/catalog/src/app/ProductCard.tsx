import type { Product } from '@coffee/contracts';
import { formatPrice } from '@coffee/ui';
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { AddToCartButton } from './AddToCartButton';

interface ProductCardProps {
  product: Product;
  canAdd: boolean;
}

export function ProductCard({ product, canAdd }: ProductCardProps) {
  const titleId = useId();
  return (
    <article
      aria-labelledby={titleId}
      className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm"
    >
      <img
        src={product.imageUrl}
        alt=""
        className="aspect-4/3 w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 id={titleId} className="text-lg font-semibold">
          <Link to={`/product/${product.id}`} className="hover:underline">
            {product.name}
          </Link>
        </h2>
        <p className="text-sm text-stone-600">
          {product.origin} · {product.roast} roast
        </p>
        <p className="text-sm text-stone-700">
          {product.tastingNotes.join(', ')}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-semibold">
            {formatPrice(product.priceCents)}
          </span>
          <AddToCartButton product={product} disabled={!canAdd} />
        </div>
      </div>
    </article>
  );
}
