/**
 * Bootstrap — Real Application Entry Point
 *
 * This file is the actual entry point for the React application.
 * It is only ever loaded via the dynamic import in index.ts, which
 * guarantees the MF shared module scope is initialized before this
 * code runs (see index.ts for full explanation).
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
