import {
  announceFallback,
  createRemoteFallbackPlugin,
  type RemoteFallbacks,
} from './app/remote-fallback';

/**
 * Entry point Module Federation loads from `runtimePlugins` in rspack.config.ts, with
 * the fallback versions as options. It runs before shared modules are available, so
 * nothing it imports may import React (see REMOTE_FALLBACK_EVENT).
 */
export default function remoteFallbackRuntimePlugin({
  fallbacks,
}: {
  fallbacks: RemoteFallbacks;
}) {
  return createRemoteFallbackPlugin(fallbacks, (remote) =>
    announceFallback(remote),
  );
}
