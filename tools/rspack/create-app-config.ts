import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';
import { NxReadySignalPlugin } from '@nx/rspack/ready-signal';
import { defineConfig, type RspackOptions } from '@rspack/cli';
import { rspack } from '@rspack/core';
import { ReactRefreshRspackPlugin } from '@rspack/plugin-react-refresh';
import { execSync } from 'node:child_process';
import * as path from 'node:path';
import { withZephyr } from 'zephyr-rspack-plugin';

type ModuleFederationOptions = ConstructorParameters<
  typeof ModuleFederationPlugin
>[0];

export interface AppConfigOptions {
  /** Absolute directory of the app (where index.html and src/ live). */
  appDir: string;
  /** Federation container name; also the Zephyr application name. */
  name: string;
  /** Local dev-server port. */
  port: number;
  /** Modules this app exposes (remotes only). */
  exposes?: Record<string, string>;
  /**
   * Remotes this app consumes (host only). Values are the *local development*
   * entries; on a production build Zephyr rewrites them to the deployed versions
   * selected by `zephyr:dependencies` in the app's package.json.
   */
  remotes?: Record<string, string>;
}

/**
 * Singletons every micro-frontend must share, so there is exactly one React
 * and one router instance on the page. Versions come from each app's package.json.
 */
const SHARED: ModuleFederationOptions['shared'] = {
  react: { singleton: true, requiredVersion: '^19.0.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  'react-router-dom': { singleton: true, requiredVersion: '^7.0.0' },
};

/** Short commit of the build: CI's GITHUB_SHA, else the local checkout, else `dev`. */
function buildCommit(): string {
  const fromCi = process.env['GITHUB_SHA'];
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', {
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'dev';
  }
}

const LOCAL_ORIGIN =
  /^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

/** Builds the Rspack config shared by the shell and every remote. */
export function createAppConfig({
  appDir,
  name,
  port,
  exposes,
  remotes,
}: AppConfigOptions) {
  return defineConfig(async (_env, argv): Promise<RspackOptions> => {
    const isDev = argv.mode !== 'production';
    const isRemote = exposes !== undefined;

    const options: RspackOptions = {
      context: appDir,
      entry: { main: './src/index.ts' },
      output: {
        path: path.resolve(appDir, 'dist'),
        // Remotes are loaded cross-origin, so they resolve chunks relative to their own entry
        // ('auto'). The host is an SPA with nested routes (/product/:id), so its assets
        // must be absolute or a deep link would request /product/main.js.
        publicPath: isRemote ? 'auto' : '/',
        uniqueName: name,
        clean: true,
      },
      devServer: {
        port,
        historyApiFallback: true,
        hot: true,
        // Remotes are fetched cross-origin by the shell during local development.
        headers: (req): Record<string, string> => {
          const origin = req.headers.origin;
          return origin && LOCAL_ORIGIN.test(origin)
            ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
            : { Vary: 'Origin' };
        },
      },
      resolve: { extensions: ['...', '.ts', '.tsx', '.jsx'] },
      module: {
        rules: [
          {
            // Tailwind CSS v4 through PostCSS; Rspack's native CSS support emits the files.
            test: /\.css$/,
            type: 'css/auto',
            use: [
              {
                loader: 'postcss-loader',
                options: {
                  postcssOptions: {
                    plugins: [['@tailwindcss/postcss', { base: appDir }]],
                  },
                },
              },
            ],
          },
          {
            // Product photos are emitted as files and uploaded with the app to Zephyr.
            test: /\.(png|jpe?g|webp|avif|svg)$/,
            type: 'asset/resource',
          },
          {
            test: /\.(j|t)sx?$/,
            exclude: [/node_modules/],
            use: {
              loader: 'builtin:swc-loader',
              options: {
                jsc: {
                  parser: { syntax: 'typescript', tsx: true },
                  transform: {
                    react: {
                      runtime: 'automatic',
                      development: isDev,
                      refresh: isDev,
                    },
                  },
                },
                env: {
                  targets:
                    'Chrome >= 87, Firefox >= 78, Edge >= 88, Safari >= 14',
                },
              },
            },
          },
        ],
      },
      plugins: [
        isDev && new ReactRefreshRspackPlugin(),
        new rspack.HtmlRspackPlugin({
          template: './index.html',
          ...(isRemote ? { excludeChunks: [name] } : {}),
        }),
        // Read by currentAppVersion() in @coffee/contracts, so each app can report the
        // build it is running (shown in the shell footer).
        new rspack.DefinePlugin({
          __APP_BUILD__: JSON.stringify({
            app: name,
            commit: buildCommit(),
            builtAt: new Date().toISOString(),
          }),
        }),
        new ModuleFederationPlugin({
          name,
          ...(isRemote ? { filename: 'remoteEntry.js', exposes } : {}),
          ...(remotes ? { remotes } : {}),
          shared: SHARED,
          // The default 'version-first' strategy fetches every remote's manifest while the
          // host boots, so one unreachable remote rejects the bootstrap and blanks the whole
          // page. 'loaded-first' defers each remote to its first import, where the shell's
          // error boundaries can contain the failure.
          shareStrategy: 'loaded-first',
          // Remote types are declared by hand in the shell (src/remotes.d.ts); the
          // generated-types workflow would need every remote served before typecheck.
          dts: false,
        }),
        new NxReadySignalPlugin(),
      ].filter(Boolean),
    };

    // Production builds are uploaded to Zephyr Cloud, which versions the app and
    // rewrites remote references to the deployed versions. Dev servers never upload,
    // and ZE_DISABLED=true opts out (pull-request CI only verifies the build).
    const deployToZephyr = !isDev && process.env['ZE_DISABLED'] !== 'true';
    return deployToZephyr ? withZephyr()(options) : options;
  });
}
