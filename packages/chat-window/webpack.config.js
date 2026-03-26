/**
 * Chat Window (Remote) Webpack Configuration
 *
 * This app is a REMOTE that exposes the main chat panel — the message list
 * and input area. Like conversation-history, it also consumes `shell/store`
 * for bi-directional state sharing.
 *
 * Port 3002 — run standalone for isolated development.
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
    publicPath: 'http://localhost:3002/',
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
      name: 'chat_window',
      filename: 'remoteEntry.js',

      exposes: {
        './ChatWindow': './src/ChatWindow',
      },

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
    port: 3002,
    hot: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
};
