/**
 * Shell (Host) Webpack Configuration
 *
 * The shell is the HOST application in our Module Federation topology.
 * It is responsible for:
 *   1. Rendering the app layout (header, sidebar slot, main slot)
 *   2. Orchestrating which REMOTE modules are loaded and where
 *   3. Owning the shared Zustand store — and EXPOSING it so remotes
 *      can consume it as a federated singleton
 *
 * Key Module Federation decisions explained inline below.
 */

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('@module-federation/enhanced/webpack');

// ---------------------------------------------------------------------------
// Shared dependency configuration
// ---------------------------------------------------------------------------
// These packages must be SINGLETONS across all federated apps.
// If React were loaded twice (once by shell, once by a remote), hooks would
// break because each copy has its own internal state. The `singleton: true`
// flag tells MF's runtime to use only one copy — whichever loaded first.
// `requiredVersion` enforces semver compatibility at runtime.
// `eager: false` (default) means the shared module is NOT bundled into the
// initial chunk; it is lazily negotiated. This is why every app needs the
// async bootstrap pattern (see src/index.ts).
const sharedDependencies = {
  react: {
    singleton: true,
    requiredVersion: '^18.3.0',
    eager: false,
  },
  'react-dom': {
    singleton: true,
    requiredVersion: '^18.3.0',
    eager: false,
  },
  // Zustand must also be a singleton. If remotes got their own Zustand copy,
  // `useChatStore` imported from `shell/store` would be disconnected from the
  // store instance used in the shell — state changes would not propagate.
  zustand: {
    singleton: true,
    requiredVersion: '^5.0.0',
    eager: false,
  },
};

module.exports = {
  entry: './src/index.ts',

  output: {
    // publicPath MUST be explicit for MF to resolve remote entry files.
    // In production, replace with your CDN/deployment URL.
    publicPath: 'http://localhost:3000/',
    clean: true,
  },

  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },

  module: {
    rules: [
      {
        test: /\.(ts|tsx)$/,
        use: [
          {
            loader: 'ts-loader',
            options: { transpileOnly: true },
          },
        ],
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },

  plugins: [
    /**
     * ModuleFederationPlugin — the heart of Module Federation.
     *
     * This plugin does several things at build time:
     *   - Generates `remoteEntry.js` which is the manifest/loader for this
     *     app's exposed modules
     *   - Rewrites dynamic imports of remote modules to fetch from the
     *     configured remote URLs at runtime
     *   - Instruments shared dependencies so the runtime can deduplicate them
     *
     * We are using `@module-federation/enhanced` (MF 2.0), which adds:
     *   - Better TypeScript support
     *   - Improved error handling and diagnostics
     *   - A composable runtime API (see docs/ARCHITECTURE.md)
     */
    new ModuleFederationPlugin({
      // `name` uniquely identifies this app in the federation graph.
      // Other apps reference this name in their `remotes` config.
      // Must be a valid JS identifier (no hyphens).
      name: 'shell',

      // The file webpack generates as the entry point for OTHER apps to load
      // this app's exposed modules. Convention is `remoteEntry.js`.
      filename: 'remoteEntry.js',

      // ---------------------------------------------------------------------------
      // exposes — BI-DIRECTIONAL FEDERATION
      // ---------------------------------------------------------------------------
      // The shell is primarily a HOST, but it can ALSO act as a remote by
      // exposing modules that other apps consume. Here we expose the Zustand
      // store so both remotes can import `shell/store` and share the exact
      // same store instance. This is the canonical pattern for cross-app
      // state sharing without a third-party state sync library.
      exposes: {
        './store': './src/store/chatStore',
      },

      // ---------------------------------------------------------------------------
      // remotes — what this host CONSUMES from other apps
      // ---------------------------------------------------------------------------
      // Syntax: '<localAlias>': '<remoteName>@<url>/remoteEntry.js'
      // The `localAlias` is how you import it in code:
      //   import Comp from 'conversation_history/ConversationHistory'
      // The `remoteName` must match the `name` field in that remote's MF config.
      remotes: {
        conversation_history:
          'conversation_history@http://localhost:3001/remoteEntry.js',
        chat_window:
          'chat_window@http://localhost:3002/remoteEntry.js',
      },

      shared: sharedDependencies,
    }),

    new HtmlWebpackPlugin({
      template: './public/index.html',
    }),
  ],

  devServer: {
    port: 3000,
    hot: true,
    // Allow requests from other origins (the remotes need to load shell's
    // remoteEntry.js, which is cross-origin in development).
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
    historyApiFallback: true,
  },
};
