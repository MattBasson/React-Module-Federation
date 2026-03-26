/**
 * Conversation History (Remote) Webpack Configuration
 *
 * This app is a REMOTE in the federation topology. It:
 *   1. Exposes the ConversationHistory component so the shell can load it
 *   2. Acts as a CONSUMER of `shell/store` — it lists the shell as a remote
 *      so it can import the Zustand store at runtime
 *
 * Because it is also a consumer of shell/store, this remote has a DEPENDENCY
 * on the shell being available at runtime. This is intentional: it demonstrates
 * bi-directional federation. In a production system you would also provide a
 * fallback (see RemoteErrorBoundary in the shell) and a standalone mock mode
 * (see bootstrap.tsx in this package).
 *
 * This app can also run STANDALONE on port 3001 for isolated development —
 * the bootstrap.tsx wraps it in a mock store provider so you can develop
 * the component without running the shell.
 */

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('@module-federation/enhanced/webpack');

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
  zustand: {
    singleton: true,
    requiredVersion: '^5.0.0',
    eager: false,
  },
};

module.exports = {
  entry: './src/index.ts',

  output: {
    publicPath: 'http://localhost:3001/',
    clean: true,
  },

  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },

  module: {
    rules: [
      {
        test: /\.(ts|tsx)$/,
        use: [{ loader: 'ts-loader', options: { transpileOnly: true } }],
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },

  plugins: [
    new ModuleFederationPlugin({
      // Must match what the shell references in its `remotes` config:
      // `conversation_history@http://localhost:3001/remoteEntry.js`
      name: 'conversation_history',
      filename: 'remoteEntry.js',

      // ---------------------------------------------------------------------------
      // exposes — what this remote offers to hosts
      // ---------------------------------------------------------------------------
      // The key (`./ConversationHistory`) becomes the import path suffix:
      //   import ConvHistory from 'conversation_history/ConversationHistory'
      exposes: {
        './ConversationHistory': './src/ConversationHistory',
      },

      // ---------------------------------------------------------------------------
      // remotes — consuming the shell's exposed store (bi-directional)
      // ---------------------------------------------------------------------------
      // By listing `shell` as a remote here, this app can import:
      //   import { useChatStore } from 'shell/store'
      // At runtime the MF runtime will load shell's remoteEntry.js and resolve
      // the store module from it — getting the SAME singleton store instance
      // that the shell and chat-window are using.
      remotes: {
        shell: 'shell@http://localhost:3000/remoteEntry.js',
      },

      shared: sharedDependencies,
    }),

    new HtmlWebpackPlugin({
      template: './public/index.html',
    }),
  ],

  devServer: {
    port: 3001,
    hot: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
};
