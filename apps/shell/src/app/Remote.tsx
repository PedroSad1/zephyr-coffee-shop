import { Button } from '@coffee/ui';
import {
  Component,
  lazy,
  Suspense,
  type ComponentType,
  type ErrorInfo,
} from 'react';

/** Loads one module exposed by a remote, e.g. `() => import('cart/CartPage')`. */
export type RemoteLoader = () => Promise<{ default: ComponentType }>;

interface RemoteProps {
  /** Human-readable name of the micro-frontend, used in messages. */
  name: string;
  load: RemoteLoader;
  /** Called when the remote fails to load or render. */
  onError?: (error: Error) => void;
  /** Render nothing while loading or on failure (headless remotes). */
  silent?: boolean;
}

interface RemoteState {
  /** The lazy component for the current attempt; replaced only on retry. */
  Loaded: ComponentType;
  error: Error | null;
}

/**
 * Renders one micro-frontend in isolation: a loading message while it downloads and a
 * fallback panel with "Try again" if it fails, so one broken remote never takes down
 * the page. The lazy component lives in this boundary's state, which commits even while
 * the remote is still loading, so the remote is requested exactly once per attempt.
 */
export class Remote extends Component<RemoteProps, RemoteState> {
  override state: RemoteState = {
    Loaded: lazy(this.props.load),
    error: null,
  };

  static getDerivedStateFromError(error: Error): Partial<RemoteState> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      `[shell] remote "${this.props.name}" failed`,
      error,
      info.componentStack,
    );
    this.props.onError?.(error);
  }

  private retry = () => {
    this.setState({ Loaded: lazy(this.props.load), error: null });
  };

  override render() {
    const { name, silent } = this.props;
    const { Loaded, error } = this.state;

    if (error) {
      if (silent) return null;
      return (
        <div
          role="alert"
          className="rounded-xl border border-stone-300 bg-white p-8 text-center"
        >
          <p className="font-medium">{name} is unavailable right now.</p>
          <p className="mt-1 text-sm text-stone-600">
            The rest of the shop keeps working.
          </p>
          <Button variant="secondary" onClick={this.retry} className="mt-4">
            Try again
          </Button>
        </div>
      );
    }

    const loading = silent ? null : (
      <p className="py-12 text-center text-stone-500">Loading {name}…</p>
    );
    return (
      <Suspense fallback={loading}>
        <Loaded />
      </Suspense>
    );
  }
}
