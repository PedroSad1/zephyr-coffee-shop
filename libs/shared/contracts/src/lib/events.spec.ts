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

  describe('payloads from a build this one was not compiled with', () => {
    // A remote released on its own can send anything; emit() cannot be bypassed in
    // TypeScript, so these dispatch the raw DOM event a broken producer would.
    const dispatchRaw = (name: string, detail: unknown) =>
      window.dispatchEvent(new CustomEvent(name, { detail }));

    it('drops a payload that breaks the contract and says why, once', () => {
      const warn = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => undefined);
      const handler = vi.fn();
      const unsubscribe = subscribe('cart:updated', handler);

      dispatchRaw('cart:updated', { itemCount: 'two', totalCents: 4300 });

      expect(handler).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toMatch(/cart:updated/);
      expect(String(warn.mock.calls[0]?.[1])).toMatch(/itemCount/);
      unsubscribe();
      warn.mockRestore();
    });

    it('keeps the receiver working after a bad payload', () => {
      const warn = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => undefined);
      const handler = vi.fn();
      const unsubscribe = subscribe('cart:updated', handler);

      dispatchRaw('cart:updated', null);
      emit('cart:updated', { itemCount: 1, totalCents: 100 });

      expect(handler).toHaveBeenCalledTimes(1);
      unsubscribe();
      warn.mockRestore();
    });

    it('delivers fields a newer producer added', () => {
      const handler = vi.fn();
      const unsubscribe = subscribe('checkout:completed', handler);

      dispatchRaw('checkout:completed', {
        orderId: 'BB-1',
        totalCents: 100,
        currency: 'USD',
      });

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ currency: 'USD' }),
      );
      unsubscribe();
    });
  });
});
