import { announceVersion, currentAppVersion } from '@coffee/contracts';
import { useEffect } from 'react';

/** Lets the shell show which catalog build is live while a catalog page is mounted. */
export function useAnnounceVersion(): void {
  useEffect(() => announceVersion(currentAppVersion()), []);
}
