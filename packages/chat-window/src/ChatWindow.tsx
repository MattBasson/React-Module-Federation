/**
 * ChatWindow — Exposed Remote Component
 *
 * This is the main chat panel exposed to the shell via:
 *   exposes: { './ChatWindow': './src/ChatWindow' }
 *
 * Like ConversationHistory, it consumes `shell/store` to:
 *   - Get the messages for the currently active conversation
 *   - Call sendMessage() when the user submits input
 *
 * When the user clicks a conversation in the ConversationHistory sidebar
 * (which is a completely separate webpack build), the `activeConversationId`
 * in the shared Zustand store changes. This component re-renders because it
 * subscribes to `getActiveConversation()`, which depends on that same store
 * slice. No direct communication between the two remotes is needed — the
 * shared store acts as the mediator.
 *
 * This is the "unidirectional data flow" pattern applied across federated
 * module boundaries.
 */

import React from 'react';
import { useChatStore } from 'shell/store';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import styles from './ChatWindow.module.css';

export default function ChatWindow() {
  // Subscribe to active conversation — re-renders when it changes
  const getActiveConversation = useChatStore((s) => s.getActiveConversation);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const activeConversation = getActiveConversation();

  return (
    <div className={styles.container}>
      <div className={styles.titleBar}>
        <div className={styles.titleContent}>
          <h1 className={styles.title}>
            {activeConversation?.title ?? 'Select a conversation'}
          </h1>
          <div className={styles.remote}>
            <span className={styles.remoteBadge}>Remote · :3002</span>
          </div>
        </div>
      </div>

      <MessageList messages={activeConversation?.messages ?? []} />

      <MessageInput
        onSend={sendMessage}
        disabled={!activeConversation}
      />
    </div>
  );
}
