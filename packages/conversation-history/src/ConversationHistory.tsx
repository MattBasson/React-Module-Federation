/**
 * ConversationHistory — Exposed Remote Component
 *
 * This is the component exposed to the shell via:
 *   exposes: { './ConversationHistory': './src/ConversationHistory' }
 *
 * KEY PATTERN: Consuming a federated store
 * ─────────────────────────────────────────
 * This component imports `useChatStore` from 'shell/store'. At build time,
 * TypeScript resolves this import using the declaration in src/types/shell.d.ts.
 * At runtime, the Module Federation runtime resolves it by loading the store
 * module exposed by the shell application.
 *
 * Because Zustand is a shared singleton AND the store module comes from a
 * single source (the shell), `useChatStore` here refers to the EXACT SAME
 * store instance as in the shell and the chat-window remote. Calling
 * `setActiveConversationId` here immediately updates the active conversation
 * visible in the chat-window remote — no events, no prop threading, no
 * message passing.
 *
 * This is the most powerful pattern in micro-frontend architecture and one
 * of the key advantages of Module Federation over iframe-based approaches.
 */

import React from 'react';
import { useChatStore } from 'shell/store';
import { ConversationItem } from './ConversationItem';
import styles from './ConversationHistory.module.css';

export default function ConversationHistory() {
  // Granular selectors — only re-render when these specific pieces change.
  // This is Zustand best practice: select the minimum state needed.
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeConversationId);
  const setActive = useChatStore((s) => s.setActiveConversationId);

  // Sort by most recently updated
  const sorted = [...conversations].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>Conversations</span>
        <button className={styles.newButton} title="New conversation">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      <div className={styles.remote}>
        <span className={styles.remoteBadge}>Remote · :3001</span>
      </div>

      <nav className={styles.list}>
        {sorted.map((conv) => (
          <ConversationItem
            key={conv.id}
            conversation={conv}
            isActive={conv.id === activeId}
            onClick={() => setActive(conv.id)}
          />
        ))}
      </nav>
    </div>
  );
}
