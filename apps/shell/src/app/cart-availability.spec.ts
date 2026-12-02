import { emit, subscribe } from '@coffee/contracts';
import { reportCartUnavailable } from './cart-availability';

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
