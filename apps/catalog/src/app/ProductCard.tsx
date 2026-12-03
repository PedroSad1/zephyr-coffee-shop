import type { Product } from '@coffee/contracts';
import { Card, Price } from '@coffee/ui';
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
    <Card as="article" aria-labelledby={titleId} className="flex flex-col">
      <img
        src={product.imageUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className="aspect-4/3 w-full bg-stone-100 object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h2 id={titleId} className="text-lg font-semibold">
          <Link
            to={`/product/${product.id}`}
            className="hover:text-brand hover:underline"
          >
            {product.name}
          </Link>
        </h2>
        <p className="text-sm text-stone-500">
          {product.origin} · <span className="capitalize">{product.roast}</span>{' '}
          roast
        </p>
        <p className="text-sm text-stone-700">
          {product.tastingNotes.join(' · ')}
        </p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <Price cents={product.priceCents} className="text-lg" />
          <AddToCartButton product={product} disabled={!canAdd} />
        </div>
      </div>
    </Card>
  );
}
