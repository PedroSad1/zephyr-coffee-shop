import '../styles.css';
import { findProduct } from '@coffee/data';
import { Badge, EmptyState, Price } from '@coffee/ui';
import { Link, useParams } from 'react-router-dom';
import { AddToCartButton } from './AddToCartButton';
import { CartUnavailableNotice } from './CartUnavailableNotice';
import { useCartAvailability } from './useCartAvailability';
import { useAnnounceVersion } from './useAnnounceVersion';

export default function ProductPage() {
  const { id = '' } = useParams();
  const product = findProduct(id);
  const { status } = useCartAvailability();
  useAnnounceVersion();

  if (!product) {
    return (
      <EmptyState
        title="Product not found"
        description="We couldn't find a coffee with that link."
        action={
          <Link to="/" className="text-brand font-medium underline">
            Back to all coffees
          </Link>
        }
      />
    );
  }

  return (
    <article className="grid gap-8 md:grid-cols-2">
      <img
        src={product.imageUrl}
        alt=""
        className="aspect-square w-full rounded-xl border border-stone-200 bg-stone-100 object-cover"
      />
      <div className="flex flex-col gap-4">
        <Link to="/" className="text-sm text-stone-600 hover:underline">
          ← All coffees
        </Link>
        <h1 className="text-3xl font-semibold">{product.name}</h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-stone-500">Origin</dt>
          <dd>{product.origin}</dd>
          <dt className="text-stone-500">Roast</dt>
          <dd className="capitalize">{product.roast}</dd>
          <dt className="text-stone-500">Weight</dt>
          <dd>{product.weightGrams} g</dd>
        </dl>
        <p className="text-stone-700">{product.description}</p>
        <ul aria-label="Tasting notes" className="flex flex-wrap gap-2">
          {product.tastingNotes.map((note) => (
            <li key={note}>
              <Badge>{note}</Badge>
            </li>
          ))}
        </ul>
        {status === 'unavailable' && <CartUnavailableNotice />}
        <div className="flex items-center gap-4">
          <Price cents={product.priceCents} className="text-2xl" />
          <AddToCartButton
            product={product}
            disabled={status !== 'available'}
          />
        </div>
      </div>
    </article>
  );
}
