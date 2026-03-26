/**
 * Type Declarations for Remote Federated Modules
 *
 * TypeScript doesn't know about modules that don't exist on disk — they are
 * resolved at runtime by the Module Federation runtime. These declarations
 * tell the TypeScript compiler what shape each remote module exports, so you
 * get type safety when importing federated components.
 *
 * Alternative approach: use `@module-federation/dts-plugin` to automatically
 * generate and sync these declarations from the remote apps. Manual
 * declarations are used here to keep the demo dependency-light and make the
 * mechanism visible.
 *
 * The string format matches the `remotes` key + the `exposes` key in the
 * remote's webpack.config.js:
 *   remote alias:  'conversation_history'  (from shell's remotes config)
 *   exposed path:  '/ConversationHistory'  (key in conversation_history's exposes)
 *   → import path: 'conversation_history/ConversationHistory'
 */

declare module 'conversation_history/ConversationHistory' {
  import type { FC } from 'react';
  const ConversationHistory: FC;
  export default ConversationHistory;
}

declare module 'chat_window/ChatWindow' {
  import type { FC } from 'react';
  const ChatWindow: FC;
  export default ChatWindow;
}
