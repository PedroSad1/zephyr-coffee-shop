import { emit, type Product } from '@coffee/contracts';

interface AddToCartButtonProps {
  product: Product;
  disabled?: boolean;
}

export function AddToCartButton({
  product,
  disabled = false,
}: AddToCartButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() =>
        emit('cart:add', {
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          quantity: 1,
        })
      }
      className="rounded-md bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:bg-stone-400"
    >
      Add to cart
    </button>
  );
}
