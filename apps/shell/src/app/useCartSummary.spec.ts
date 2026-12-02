import { emit, subscribe } from '@coffee/contracts';
import { act, renderHook } from '@testing-library/react';
import { useCartSummary } from './useCartSummary';

describe('useCartSummary', () => {
  it('starts empty', () => {
    const { result } = renderHook(() => useCartSummary());
    expect(result.current).toEqual({ itemCount: 0, totalCents: 0 });
  });

  it('follows cart:updated events', () => {
    const { result } = renderHook(() => useCartSummary());
    act(() => emit('cart:updated', { itemCount: 3, totalCents: 4950 }));
    expect(result.current).toEqual({ itemCount: 3, totalCents: 4950 });
  });

  it('asks for the current state after subscribing, so a cart that loaded first still answers', () => {
    // Simulates a CartRuntime that mounted before the header: it only answers sync requests.
    const stopRuntime = subscribe('cart:sync-request', () =>
      emit('cart:updated', { itemCount: 2, totalCents: 3300 }),
    );

    const { result } = renderHook(() => useCartSummary());

    expect(result.current).toEqual({ itemCount: 2, totalCents: 3300 });
    stopRuntime();
  });
});
