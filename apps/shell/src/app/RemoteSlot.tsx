import {
  lazy,
  useContext,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import { RemoteAttemptContext } from './remote-attempt';

type RemoteLoader = () => Promise<{ default: ComponentType }>;

interface CachedRemote {
  attempt: number;
  Component: LazyExoticComponent<ComponentType>;
}

/**
 * One lazy component per loader, cached outside React state. A component that suspends
 * on its first mount never commits, so React discards its state; creating the lazy
 * component inside useState would request the remote again on every render — an
 * infinite request loop when the remote is down.
 */
const cache = new WeakMap<RemoteLoader, CachedRemote>();

function getRemote(load: RemoteLoader, attempt: number) {
  const cached = cache.get(load);
  if (cached && cached.attempt === attempt) return cached.Component;
  const Component = lazy(load);
  cache.set(load, { attempt, Component });
  return Component;
}

interface RemoteSlotProps {
  load: RemoteLoader;
}

/** Renders a lazily loaded remote; retrying in RemoteBoundary requests it again. */
export function RemoteSlot({ load }: RemoteSlotProps) {
  const attempt = useContext(RemoteAttemptContext);
  const Remote = getRemote(load, attempt);
  // The component comes from a module-level cache, so its identity is stable across
  // renders (it only changes on an explicit retry). That is exactly what this rule
  // protects, but it can't see through the cache.
  // eslint-disable-next-line react-hooks/static-components
  return <Remote />;
}
