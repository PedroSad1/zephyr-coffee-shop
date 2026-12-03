import { emit, type Product } from '@coffee/contracts';
import { Button } from '@coffee/ui';

interface AddToCartButtonProps {
  product: Product;
  disabled?: boolean;
}

export function AddToCartButton({
  product,
  disabled = false,
}: AddToCartButtonProps) {
  return (
    <Button
      disabled={disabled}
      onClick={() =>
        emit('cart:add', {
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          quantity: 1,
        })
      }
    >
      Add to cart
    </Button>
  );
}
