import { writeFile } from 'node:fs/promises';
import * as path from 'node:path';

/**
 * Whether a production build uploads to Zephyr Cloud. Off unless the build asks for
 * it with ZE_DEPLOY=true, which only CI's deploy jobs set: a build on a laptop, or in
 * the pull-request checks, never publishes a version by accident.
 */
export function deploysToZephyr(env: NodeJS.ProcessEnv = process.env): boolean {
  return env['ZE_DEPLOY'] === 'true';
}

/** Written next to the app (`apps/<app>/zephyr-deployment.json`) by a deploying build. */
export const DEPLOYMENT_FILE = 'zephyr-deployment.json';

/**
 * Zephyr build hooks that record where the build was deployed, as
 * `{ "app": "<name>", "url": "<version URL>" }` in DEPLOYMENT_FILE. CI reads the
 * deployed URLs from there (the release candidate, the PR's remotes) instead of
 * searching the build log. Passed to `withZephyr()` by the Rspack and Vite configs
 * alike.
 */
export function recordDeployment(appDir: string, app: string) {
  return {
    onDeployComplete: async ({ url }: { url: string }) => {
      await writeFile(
        path.join(appDir, DEPLOYMENT_FILE),
        `${JSON.stringify({ app, url }, null, 2)}\n`,
      );
    },
  };
}
