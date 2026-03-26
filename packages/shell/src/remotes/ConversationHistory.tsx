/**
 * ConversationHistory — Federated Remote Wrapper
 *
 * This file is what the shell actually renders. It is a thin wrapper that:
 *   1. Lazily imports the real component from the conversation-history remote
 *   2. Wraps it in a Suspense boundary for loading state
 *   3. Wraps it in a RemoteErrorBoundary for failure resilience
 *
 * React.lazy() is the standard mechanism for code splitting and is the
 * recommended way to load federated modules. The dynamic import string
 * 'conversation_history/ConversationHistory' is resolved at RUNTIME by
 * webpack's Module Federation runtime — it is not a local file path.
 *
 * The TypeScript type for this import comes from:
 *   src/types/remote-modules.d.ts
 */

import React, { lazy, Suspense } from 'react';
import { RemoteErrorBoundary } from '../components/RemoteErrorBoundary';
import styles from './RemoteSlot.module.css';

// This dynamic import is intercepted by the MF runtime. At runtime:
//   1. MF checks if conversation_history's remoteEntry.js has been loaded
//   2. If not, it fetches http://localhost:3001/remoteEntry.js
//   3. It resolves the './ConversationHistory' exposed module
//   4. Returns it as a standard ES module
const LazyConversationHistory = lazy(
  () => import('conversation_history/ConversationHistory')
);

function SidebarSkeleton() {
  return (
    <div className={styles.skeleton}>
      {[...Array(6)].map((_, i) => (
        <div key={i} className={styles.skeletonItem}>
          <div className={styles.skeletonLine} style={{ width: `${60 + (i % 3) * 15}%` }} />
          <div className={styles.skeletonLine} style={{ width: '45%', opacity: 0.5 }} />
        </div>
      ))}
    </div>
  );
}

export function ConversationHistory() {
  return (
    <RemoteErrorBoundary remoteName="ConversationHistory (port 3001)">
      <Suspense fallback={<SidebarSkeleton />}>
        <LazyConversationHistory />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
