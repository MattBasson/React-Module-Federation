/**
 * Type declarations for modules imported from the shell remote.
 * Mirrors packages/shell/src/store/chatStore.ts exports.
 * See packages/conversation-history/src/types/shell.d.ts for full explanation.
 */

declare module 'shell/store' {
  export interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }

  export interface Conversation {
    id: string;
    title: string;
    preview: string;
    updatedAt: Date;
    messages: Message[];
  }

  export interface ChatStore {
    conversations: Conversation[];
    activeConversationId: string | null;
    setActiveConversationId: (id: string) => void;
    getActiveConversation: () => Conversation | undefined;
    sendMessage: (content: string) => void;
  }

  import type { UseBoundStore, StoreApi } from 'zustand';
  export const useChatStore: UseBoundStore<StoreApi<ChatStore>>;
}
