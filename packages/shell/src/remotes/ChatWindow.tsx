/**
 * ChatWindow — Federated Remote Wrapper
 *
 * Same pattern as ConversationHistory.tsx. See that file for detailed
 * explanation of the lazy + Suspense + ErrorBoundary pattern.
 */

import React, { lazy, Suspense } from 'react';
import { RemoteErrorBoundary } from '../components/RemoteErrorBoundary';
import styles from './RemoteSlot.module.css';

const LazyChatWindow = lazy(
  () => import('chat_window/ChatWindow')
);

function ChatSkeleton() {
  return (
    <div className={styles.chatSkeleton}>
      <div className={styles.chatSkeletonMessages}>
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className={styles.chatSkeletonBubble}
            style={{ alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end' }}
          >
            <div
              className={styles.skeletonLine}
              style={{ width: `${120 + (i % 3) * 60}px` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatWindow() {
  return (
    <RemoteErrorBoundary remoteName="ChatWindow (port 3002)">
      <Suspense fallback={<ChatSkeleton />}>
        <LazyChatWindow />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
