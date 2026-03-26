/**
 * MockStoreProvider for standalone chat-window development.
 * See packages/conversation-history/src/MockStoreProvider.tsx for explanation.
 */

import React, { ReactNode } from 'react';
import { create } from 'zustand';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
interface Conversation {
  id: string;
  title: string;
  preview: string;
  updatedAt: Date;
  messages: Message[];
}
interface MockStore {
  conversations: Conversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string) => void;
  getActiveConversation: () => Conversation | undefined;
  sendMessage: (content: string) => void;
}

const MOCK_CONVERSATION: Conversation = {
  id: 'standalone',
  title: 'Standalone mode',
  preview: 'Running without shell',
  updatedAt: new Date(),
  messages: [
    {
      id: '1',
      role: 'assistant',
      content:
        'Hello! You are viewing the chat-window remote in standalone mode (port 3002). ' +
        'The shell is not running, so this mock store is providing the data. ' +
        'Type a message to try the interaction.',
      timestamp: new Date(),
    },
  ],
};

export const useMockStore = create<MockStore>((set, get) => ({
  conversations: [MOCK_CONVERSATION],
  activeConversationId: 'standalone',
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  getActiveConversation: () => get().conversations[0],
  sendMessage: (content) => {
    const userMsg: Message = {
      id: `${Date.now()}-user`,
      role: 'user',
      content,
      timestamp: new Date(),
    };
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === 'standalone'
          ? { ...c, messages: [...c.messages, userMsg] }
          : c
      ),
    }));
    setTimeout(() => {
      const aiMsg: Message = {
        id: `${Date.now()}-ai`,
        role: 'assistant',
        content: 'Mock response in standalone mode. When integrated with the shell, responses come from the shared Zustand store.',
        timestamp: new Date(),
      };
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === 'standalone'
            ? { ...c, messages: [...c.messages, aiMsg] }
            : c
        ),
      }));
    }, 400);
  },
}));

export const MockStoreContext = React.createContext<typeof useMockStore | null>(null);

export function MockStoreProvider({ children }: { children: ReactNode }) {
  return (
    <MockStoreContext.Provider value={useMockStore}>
      {children}
    </MockStoreContext.Provider>
  );
}
