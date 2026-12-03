import '../styles.css';
import type { Roast } from '@coffee/contracts';
import { products } from '@coffee/data';
import { useSearchParams } from 'react-router-dom';
import { CartUnavailableNotice } from './CartUnavailableNotice';
import { ProductCard } from './ProductCard';
import { parseRoast, RoastFilter } from './RoastFilter';
import { useCartAvailability } from './useCartAvailability';
import { useAnnounceVersion } from './useAnnounceVersion';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const roast = parseRoast(searchParams.get('roast'));
  const { status } = useCartAvailability();
  useAnnounceVersion();

  const visible = roast ? products.filter((p) => p.roast === roast) : products;

  const changeRoast = (next: Roast | null) => {
    setSearchParams(next ? { roast: next } : {});
  };

  return (
    <section>
      <h1 className="mb-2 text-3xl font-semibold">
        Specialty coffee, freshly roasted
      </h1>
      <p className="mb-6 text-stone-600">
        Single origins and blends, roasted to order.
      </p>
      {status === 'unavailable' && <CartUnavailableNotice />}
      <RoastFilter value={roast} onChange={changeRoast} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            canAdd={status === 'available'}
          />
        ))}
      </div>
    </section>
  );
}
