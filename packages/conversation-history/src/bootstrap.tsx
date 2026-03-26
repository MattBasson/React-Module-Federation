/**
 * Standalone Bootstrap — Development Mode
 *
 * This file is only used when running conversation-history STANDALONE on
 * port 3001 (not when it's loaded as a remote by the shell).
 *
 * When loaded as a remote, the shell's bootstrap.tsx mounts the React root
 * and the conversation-history component is simply rendered inside it.
 * This file is never executed in that case.
 *
 * Running standalone is useful for:
 *   - Isolated UI development without needing the shell
 *   - Testing the component in isolation
 *   - Verifying the component works before integrating
 *
 * Because `shell/store` won't be available when running standalone (shell
 * isn't running), we provide a mock store. The MF runtime will try to load
 * shell's remoteEntry.js and fail — the mock store is the fallback.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import ConversationHistory from './ConversationHistory';
import { MockStoreProvider } from './MockStoreProvider';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

// In standalone mode, wrap with a mock store that satisfies the
// shell/store interface without needing the shell to be running.
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <MockStoreProvider>
      <ConversationHistory />
    </MockStoreProvider>
  </React.StrictMode>
);
