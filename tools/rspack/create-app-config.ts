import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';
import { NxReadySignalPlugin } from '@nx/rspack/ready-signal';
import { defineConfig, type RspackOptions } from '@rspack/cli';
import { rspack } from '@rspack/core';
import { ReactRefreshRspackPlugin } from '@rspack/plugin-react-refresh';
import * as path from 'node:path';
import { withZephyr } from 'zephyr-rspack-plugin';
import { deploysToZephyr, recordDeployment } from './deploy';
import { appBuildDefine } from './build-info';
import { SHARED_SINGLETONS } from './shared';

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
  /**
   * Module Federation runtime plugins (host only), e.g. the shell's remote fallback.
   * A function, because a plugin's options can differ between dev and production.
   */
  runtimePlugins?: (context: { isDev: boolean }) => RuntimePlugins;
}

type RuntimePlugins = NonNullable<
  ConstructorParameters<typeof ModuleFederationPlugin>[0]['runtimePlugins']
>;

const LOCAL_ORIGIN =
  /^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

/** Builds the Rspack config shared by the shell and every remote. */
export function createAppConfig({
  appDir,
  name,
  port,
  exposes,
  remotes,
  runtimePlugins,
}: AppConfigOptions) {
  return defineConfig(async (_env, argv): Promise<RspackOptions> => {
    const isDev = argv.mode !== 'production';
    const isRemote = exposes !== undefined;
    // One value per build: compiled in (DefinePlugin) and emitted as version.json.
    const build = appBuildDefine(name);

    const options: RspackOptions = {
      context: appDir,
      entry: { main: './src/main.tsx' },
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
        new rspack.DefinePlugin({ __APP_BUILD__: build }),
        // The same facts as a file next to the bundle, so a page can ask which build is
        // deployed now and compare it with the one it runs (the shell's update banner).
        {
          apply(compiler: rspack.Compiler) {
            compiler.hooks.thisCompilation.tap('VersionJson', (compilation) => {
              compilation.emitAsset(
                'version.json',
                new compiler.webpack.sources.RawSource(build),
              );
            });
          },
        },
        new ModuleFederationPlugin({
          name,
          ...(isRemote ? { filename: 'remoteEntry.js', exposes } : {}),
          ...(remotes ? { remotes } : {}),
          ...(runtimePlugins
            ? { runtimePlugins: runtimePlugins({ isDev }) }
            : {}),
          shared: SHARED_SINGLETONS,
          // The default 'version-first' strategy fetches every remote's manifest while the
          // host boots, so one unreachable remote rejects the bootstrap and blanks the whole
          // page. 'loaded-first' defers each remote to its first import, where the shell's
          // error boundaries can contain the failure.
          shareStrategy: 'loaded-first',
          // Both sides are typed from one contract instead (RemoteModuleMap in
          // @coffee/contracts); generated types would need every remote served first.
          dts: false,
          // The federation runtime initialises before the entry runs, so React and the
          // other shared modules can be imported at the top of main.tsx. Without it,
          // every app needs an `import('./bootstrap')` indirection as its entry.
          experiments: { asyncStartup: true },
        }),
        new NxReadySignalPlugin(),
      ].filter(Boolean),
    };

    // A deploying build is uploaded to Zephyr Cloud, which versions the app and
    // rewrites remote references to the deployed versions. Opt-in (ZE_DEPLOY=true, set
    // by CI's deploy jobs); dev servers never upload.
    return !isDev && deploysToZephyr()
      ? withZephyr({ hooks: recordDeployment(appDir, name) })(options)
      : options;
  });
}
