/**
 * MockStoreProvider — Standalone Development Aid
 *
 * When the conversation-history remote runs standalone (port 3001 without
 * the shell), it cannot load `shell/store` because the shell isn't running.
 *
 * This provider injects a mock Zustand store directly into the module scope
 * so the ConversationHistory component has data to render. This is the
 * "standalone mode" pattern for micro-frontends: each remote should be
 * developable without its host.
 *
 * Implementation: we create a local Zustand store with mock data, then
 * monkey-patch the module cache so that `import('shell/store')` resolves
 * to our local store. In practice, since webpack federation handles module
 * resolution at build time, the cleaner approach is an environment variable
 * or a separate webpack config for standalone mode. This file shows the
 * concept clearly.
 *
 * NOTE: This file is NOT bundled when the remote is loaded by the shell
 * (bootstrap.tsx is only the standalone entry). It is purely a dev tool.
 */

import React, { ReactNode, useEffect, useState } from 'react';
import { create } from 'zustand';

// Re-create a local mock store matching the shell/store interface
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

const MOCK_DATA: Conversation[] = [
  {
    id: '1',
    title: 'Standalone mode example',
    preview: 'This is the conversation-history remote running standalone',
    updatedAt: new Date(),
    messages: [],
  },
  {
    id: '2',
    title: 'No shell required',
    preview: 'Develop and test this remote without running the shell',
    updatedAt: new Date(),
    messages: [],
  },
  {
    id: '3',
    title: 'Mock store injected',
    preview: 'The store data here comes from MockStoreProvider',
    updatedAt: new Date(),
    messages: [],
  },
];

export const useMockStore = create<MockStore>((set, get) => ({
  conversations: MOCK_DATA,
  activeConversationId: '1',
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  getActiveConversation: () => {
    const { conversations, activeConversationId } = get();
    return conversations.find((c) => c.id === activeConversationId);
  },
  sendMessage: () => {},
}));

// Replace the federated shell/store with our mock in standalone mode.
// webpack's __webpack_require__ cache would be the real injection point;
// here we use a React context to pass it through the component tree.
export const MockStoreContext = React.createContext<typeof useMockStore | null>(null);

export function MockStoreProvider({ children }: { children: ReactNode }) {
  return (
    <MockStoreContext.Provider value={useMockStore}>
      {children}
    </MockStoreContext.Provider>
  );
}
