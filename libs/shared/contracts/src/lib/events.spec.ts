import { emit, subscribe } from './events';
import type { CartEventMap } from './types';

describe('cart event contract', () => {
  it('delivers the exact detail to a subscriber', () => {
    const handler = vi.fn();
    const detail: CartEventMap['cart:add'] = {
      productId: 'ethiopia-yirgacheffe',
      name: 'Ethiopia Yirgacheffe',
      priceCents: 1890,
      quantity: 1,
    };
    const unsubscribe = subscribe('cart:add', handler);

    emit('cart:add', detail);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(detail);
    unsubscribe();
  });

  it('stops delivering after unsubscribe', () => {
    const handler = vi.fn();
    const unsubscribe = subscribe('cart:updated', handler);

    unsubscribe();
    emit('cart:updated', { itemCount: 1, totalCents: 100 });

    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps events on a custom target isolated from window', () => {
    const target = new EventTarget();
    const onWindow = vi.fn();
    const onTarget = vi.fn();
    const offWindow = subscribe('cart:sync-request', onWindow);
    const offTarget = subscribe('cart:sync-request', onTarget, target);

    emit('cart:sync-request', {}, target);

    expect(onTarget).toHaveBeenCalledTimes(1);
    expect(onWindow).not.toHaveBeenCalled();
    offWindow();
    offTarget();
  });

  it('does not call a handler for a different event name', () => {
    const onAdd = vi.fn();
    const unsubscribe = subscribe('cart:add', onAdd);

    emit('cart:updated', { itemCount: 0, totalCents: 0 });

    expect(onAdd).not.toHaveBeenCalled();
    unsubscribe();
  });
});
