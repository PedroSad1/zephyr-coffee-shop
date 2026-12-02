import { findProduct } from '@coffee/data';
import { formatPrice } from '@coffee/ui';
import { Link, useParams } from 'react-router-dom';
import { AddToCartButton } from './AddToCartButton';
import { CartUnavailableNotice } from './CartUnavailableNotice';
import { useCartAvailability } from './useCartAvailability';

export default function ProductPage() {
  const { id = '' } = useParams();
  const product = findProduct(id);
  const { available } = useCartAvailability();

  if (!product) {
    return (
      <section className="py-12 text-center">
        <h1 className="text-2xl font-semibold">Product not found</h1>
        <p className="mt-2 text-stone-600">
          We couldn&apos;t find a coffee with that link.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block font-medium text-amber-800 underline"
        >
          Back to all coffees
        </Link>
      </section>
    );
  }

  return (
    <article className="grid gap-8 md:grid-cols-2">
      <img src={product.imageUrl} alt="" className="w-full rounded-lg" />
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
            <li
              key={note}
              className="rounded-full bg-stone-100 px-3 py-1 text-sm"
            >
              {note}
            </li>
          ))}
        </ul>
        {!available && <CartUnavailableNotice />}
        <div className="flex items-center gap-4">
          <span className="text-2xl font-semibold">
            {formatPrice(product.priceCents)}
          </span>
          <AddToCartButton product={product} disabled={!available} />
        </div>
      </div>
    </article>
  );
}
