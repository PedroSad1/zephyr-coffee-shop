import { createContext } from 'react';

/**
 * How many times the user asked RemoteBoundary to retry. RemoteSlot uses it to decide
 * whether to reuse the cached lazy component or request the remote again.
 */
export const RemoteAttemptContext = createContext(0);
