/**
 * Whether a production build uploads to Zephyr Cloud. Off unless the build asks for
 * it with ZE_DEPLOY=true, which only CI's deploy jobs set: a build on a laptop, or in
 * the pull-request checks, never publishes a version by accident.
 */
export function deploysToZephyr(env: NodeJS.ProcessEnv = process.env): boolean {
  return env['ZE_DEPLOY'] === 'true';
}
