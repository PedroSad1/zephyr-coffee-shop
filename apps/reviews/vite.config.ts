/// <reference types='vitest' />
import { appBuildDefine } from '@coffee/rspack-config/build-info';
import { federation } from '@module-federation/vite';
import tailwind from '@tailwindcss/postcss';
import react from '@vitejs/plugin-react';
import { defineConfig, type PluginOption } from 'vite';
import { withZephyr } from 'vite-plugin-zephyr';

const PORT = 8103;

/**
 * `reviews` is the one remote built with Vite instead of Rspack, to show that the
 * Rspack shell and Zephyr do not care which bundler produced a remote. Its federation
 * name, shared singletons and port follow the same rules as the Rspack apps.
 */
const mfConfig = {
  name: 'reviews',
  filename: 'remoteEntry.js',
  manifest: true,
  exposes: { './ProductReviews': './src/app/ProductReviews.tsx' },
  shared: {
    react: { singleton: true, requiredVersion: '^19.0.0' },
    'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
    'react-router-dom': { singleton: true, requiredVersion: '^7.0.0' },
  },
  dts: false,
};

export default defineConfig(({ command, mode }) => {
  const isTest = mode === 'test';
  // Same switch as the Rspack apps: production builds upload to Zephyr unless
  // ZE_DISABLED=true (pull-request checks only verify the build).
  const deployToZephyr =
    command === 'build' && process.env['ZE_DISABLED'] !== 'true';

  const federationPlugins: PluginOption[] = isTest
    ? []
    : deployToZephyr
      ? [withZephyr({ mfConfig })]
      : [federation(mfConfig)];

  return {
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/apps/reviews',
    define: { __APP_BUILD__: appBuildDefine('reviews') },
    plugins: [react(), ...federationPlugins],
    css: { postcss: { plugins: [tailwind({ base: import.meta.dirname })] } },
    server: {
      port: PORT,
      strictPort: true,
      origin: `http://localhost:${PORT}`,
      cors: { origin: /^https?:\/\/localhost(?::\d+)?$/ },
    },
    preview: { port: PORT, strictPort: true },
    // Chunks are loaded cross-origin by the shell, so they resolve relative to the
    // remote entry instead of the host page.
    experimental: { renderBuiltUrl: () => ({ relative: true }) },
    build: { target: 'chrome89', outDir: 'dist', emptyOutDir: true },
    test: {
      name: 'reviews',
      watch: false,
      globals: true,
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      setupFiles: ['./src/test-setup.ts'],
      reporters: ['default'],
    },
  };
});
