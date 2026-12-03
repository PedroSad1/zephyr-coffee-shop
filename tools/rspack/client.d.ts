// Ambient types for files the shared Rspack config bundles, like `vite/client`.
// Add "@coffee/rspack-config/client" to a project's `compilerOptions.types`.

/** Side-effect stylesheet imports (Tailwind via PostCSS). */
declare module '*.css';

/** Image imports resolve to the URL of the emitted file (`asset/resource`). */
declare module '*.webp' {
  const url: string;
  export default url;
}
declare module '*.png' {
  const url: string;
  export default url;
}
declare module '*.jpg' {
  const url: string;
  export default url;
}
declare module '*.svg' {
  const url: string;
  export default url;
}
