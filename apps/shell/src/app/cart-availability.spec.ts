import { emit, subscribe } from '@coffee/contracts';
import { act, renderHook } from '@testing-library/react';
import {
  reportCartUnavailable,
  useReportCartUnavailable,
} from './cart-availability';

describe('reportCartUnavailable', () => {
  it('announces the failure immediately', () => {
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);
    const dispose = reportCartUnavailable('network error');
    expect(seen).toHaveBeenCalledWith({ reason: 'network error' });
    stop();
    dispose();
  });

  it('answers later sync requests while the cart is down', () => {
    const dispose = reportCartUnavailable('network error');
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);

    emit('cart:sync-request', {});

    expect(seen).toHaveBeenCalledWith({ reason: 'network error' });
    stop();
    dispose();
  });

  it('stops answering after dispose', () => {
    const dispose = reportCartUnavailable('network error');
    dispose();
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);

    emit('cart:sync-request', {});

    expect(seen).not.toHaveBeenCalled();
    stop();
  });
});

describe('useReportCartUnavailable', () => {
  it('reports nothing until the cart runtime fails', () => {
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);
    renderHook(() => useReportCartUnavailable());

    emit('cart:sync-request', {});

    expect(seen).not.toHaveBeenCalled();
    stop();
  });

  it('reports the failure and stops answering when unmounted', () => {
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);
    const { result, unmount } = renderHook(() => useReportCartUnavailable());

    act(() => result.current(new Error('remoteEntry.js 404')));
    expect(seen).toHaveBeenCalledWith({ reason: 'remoteEntry.js 404' });

    unmount();
    seen.mockClear();
    emit('cart:sync-request', {});
    expect(seen).not.toHaveBeenCalled();
    stop();
  });

  it('reports a failure that was thrown as something other than an Error', () => {
    // A remote's loader can reject with anything (a string, an event); the reason
    // must still be a string for the event schema.
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);
    const { result, unmount } = renderHook(() => useReportCartUnavailable());

    act(() => result.current('ScriptExternalLoadError' as unknown as Error));

    expect(seen).toHaveBeenCalledWith({ reason: 'ScriptExternalLoadError' });
    unmount();
    stop();
  });
});
