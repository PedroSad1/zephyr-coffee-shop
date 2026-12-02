import { lazy, useState, type ComponentType } from 'react';

interface RemoteSlotProps {
  load: () => Promise<{ default: ComponentType }>;
}

/**
 * Renders a lazily loaded remote. The lazy component is created per mount, so when
 * RemoteBoundary retries (remounting its children) the remote is fetched again
 * instead of replaying a cached failure.
 */
export function RemoteSlot({ load }: RemoteSlotProps) {
  const [Remote] = useState(() => lazy(load));
  return <Remote />;
}
