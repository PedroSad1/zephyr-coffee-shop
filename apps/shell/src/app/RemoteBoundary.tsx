import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';

interface RemoteBoundaryProps {
  /** Human-readable name of the micro-frontend, used in messages. */
  name: string;
  children: ReactNode;
  /** Called once when the remote fails to load or render. */
  onError?: (error: Error) => void;
  /** Render nothing instead of a panel on failure (for headless remotes). */
  silent?: boolean;
}

interface RemoteBoundaryState {
  error: Error | null;
  attempt: number;
}

/**
 * Isolates one micro-frontend: shows a loading message while it downloads and a
 * fallback panel if it fails, so one broken remote never takes down the whole page.
 */
export class RemoteBoundary extends Component<
  RemoteBoundaryProps,
  RemoteBoundaryState
> {
  override state: RemoteBoundaryState = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<RemoteBoundaryState> {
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
    this.setState(({ attempt }) => ({ error: null, attempt: attempt + 1 }));
  };

  override render() {
    const { name, children, silent } = this.props;
    const { error, attempt } = this.state;

    if (error) {
      if (silent) return null;
      return (
        <div
          role="alert"
          className="rounded-lg border border-stone-300 bg-stone-50 p-6 text-center"
        >
          <p className="font-medium">{name} is unavailable right now.</p>
          <p className="mt-1 text-sm text-stone-600">
            The rest of the shop keeps working.
          </p>
          <button
            type="button"
            onClick={this.retry}
            className="mt-4 rounded-md border border-stone-400 px-4 py-1.5 text-sm hover:bg-white"
          >
            Try again
          </button>
        </div>
      );
    }

    return (
      <Suspense
        key={attempt}
        fallback={
          silent ? null : (
            <p className="py-12 text-center text-stone-500">Loading {name}…</p>
          )
        }
      >
        {children}
      </Suspense>
    );
  }
}
