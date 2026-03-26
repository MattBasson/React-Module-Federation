/**
 * App — Shell Root Component
 *
 * The shell composes the full application by placing federated remote
 * components into the layout slots. From App.tsx's perspective, the
 * imported components look like any other React component — the fact that
 * they are loaded from separate webpack builds running on different ports
 * is completely transparent at the component level.
 *
 * All the federation "magic" is in:
 *   - webpack.config.js (build-time configuration)
 *   - src/remotes/*.tsx (runtime lazy loading + error handling)
 */

import React from 'react';
import { Layout } from './components/Layout';
import { ConversationHistory } from './remotes/ConversationHistory';
import { ChatWindow } from './remotes/ChatWindow';
import './App.css';

export default function App() {
  return (
    <Layout
      sidebar={<ConversationHistory />}
      main={<ChatWindow />}
    />
  );
}
