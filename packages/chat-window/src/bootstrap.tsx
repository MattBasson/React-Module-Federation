/**
 * Standalone Bootstrap — Development Mode
 * See packages/conversation-history/src/bootstrap.tsx for explanation.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import ChatWindow from './ChatWindow';
import { MockStoreProvider } from './MockStoreProvider';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <MockStoreProvider>
      <ChatWindow />
    </MockStoreProvider>
  </React.StrictMode>
);
