/**
 * Type declarations for modules imported from the shell remote.
 *
 * The conversation-history app imports `shell/store` at runtime via MF.
 * TypeScript needs to know the shape of that module. These declarations
 * mirror the types exported from packages/shell/src/store/chatStore.ts.
 *
 * In a team workflow, you would:
 *   a) Publish these types as part of a shared npm package, OR
 *   b) Use @module-federation/dts-plugin to auto-generate and sync them
 *
 * For this demo, manual declarations keep the example self-contained.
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
