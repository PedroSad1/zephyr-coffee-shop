import { announceVersion, emit } from '@coffee/contracts';
import { act, render, screen } from '@testing-library/react';
import { clearFallbacks } from './fallback-status';
import { announceFallback } from './remote-fallback';
import { VersionFooter } from './VersionFooter';

describe('VersionFooter', () => {
  it('lists each micro-frontend with its Zephyr build and commit', () => {
    render(<VersionFooter />);

    act(() =>
      emit('app:version', {
        app: 'cart',
        commit: 'e6a258d',
        builtAt: '2026-12-03T02:57:48Z',
        zephyrBuild: 8,
      }),
    );

    const list = screen.getByRole('list', { name: /running versions/i });
    expect(list).toHaveTextContent('cart #8');
    expect(list).toHaveTextContent('e6a258d');
  });

  it('asks for versions on mount, so remotes that loaded earlier still show up', () => {
    const stop = announceVersion({
      app: 'catalog',
      commit: 'c665903',
      builtAt: '2026-12-03T02:57:48Z',
    });

    render(<VersionFooter />);

    expect(
      screen.getByRole('list', { name: /running versions/i }),
    ).toHaveTextContent('catalog · c665903');
    stop();
  });

  it('keeps one entry per app, showing the latest announcement', () => {
    render(<VersionFooter />);
    act(() =>
      emit('app:version', { app: 'cart', commit: 'aaaaaaa', builtAt: '' }),
    );
    act(() =>
      emit('app:version', { app: 'cart', commit: 'bbbbbbb', builtAt: '' }),
    );

    const items = screen
      .getAllByRole('listitem')
      .filter((li) => li.textContent?.startsWith('cart'));
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('bbbbbbb');
  });

  it('marks a remote that is running its fallback version', () => {
    render(<VersionFooter />);
    act(() => {
      emit('app:version', {
        app: 'cart',
        commit: 'aaaaaaa',
        builtAt: '',
        zephyrBuild: 12,
      });
      announceFallback('cart');
    });

    const cart = screen
      .getAllByRole('listitem')
      .find((li) => li.textContent?.startsWith('cart'));
    expect(cart).toHaveTextContent('cart #12 · aaaaaaa · fallback');
    act(() => clearFallbacks());
    expect(cart).not.toHaveTextContent('fallback');
  });
});
