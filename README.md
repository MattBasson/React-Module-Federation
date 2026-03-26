# React Module Federation — AI Chat Demo

A production-ready reference implementation of **Module Federation 2.0** (`@module-federation/enhanced`) using React 18, TypeScript, and Webpack 5.

The application is an AI chat client — similar in structure to Claude or ChatGPT — with a conversation history sidebar and a main chat panel. It uses no real AI API; all data is mocked. The point is the architecture: every key Module Federation concept is articulated clearly in code and comments.

---

## Architecture at a Glance

```
┌─────────────────────────────────────────────────────────────────────┐
│  Shell (Host)  :3000                                                 │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │  Layout (shell-owned)                                           ││
│  │  ┌─────────────────────────┐  ┌──────────────────────────────┐ ││
│  │  │ ConversationHistory     │  │ ChatWindow                   │ ││
│  │  │ Remote  :3001           │  │ Remote  :3002                │ ││
│  │  │                         │  │                              │ ││
│  │  │  • ConversationItem     │  │  • MessageList               │ ││
│  │  │  • useChatStore ←───┐   │  │  • MessageInput              │ ││
│  │  └─────────────────────│───┘  │  • useChatStore ←───┐        │ ││
│  │                         │     └──────────────────────│────────┘ ││
│  │                         └──────────────┐             │          ││
│  │                   shell/store (federated, singleton)  │          ││
│  │                         ┌──────────────┘─────────────┘          ││
│  │                         │                                        ││
│  │                    chatStore.ts (Zustand)                        ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘

Three independent webpack builds. Composed at runtime, not at compile time.
```

### The three apps

| App | Port | Role | Exposes | Consumes |
|-----|------|------|---------|---------|
| `shell` | 3000 | Host | `./store` | `conversation_history/ConversationHistory`, `chat_window/ChatWindow` |
| `conversation-history` | 3001 | Remote | `./ConversationHistory` | `shell/store` |
| `chat-window` | 3002 | Remote | `./ChatWindow` | `shell/store` |

---

## Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Start all three dev servers concurrently
npm start
```

Open **http://localhost:3000** — you should see the full AI chat UI.

Each app also runs standalone for isolated development:
- http://localhost:3001 — conversation-history remote only (with mock data)
- http://localhost:3002 — chat-window remote only (with mock data)

### Production build

```bash
# Build order matters: remotes before shell
npm run build
```

---

## Project Structure

```
packages/
├── shell/                          # Host application (port 3000)
│   ├── webpack.config.js           ← MF host config (remotes + exposes)
│   └── src/
│       ├── index.ts                ← Async bootstrap entry (CRITICAL — read this first)
│       ├── bootstrap.tsx           ← React root render
│       ├── App.tsx                 ← Composes remote components into layout
│       ├── store/
│       │   └── chatStore.ts        ← Zustand store — also EXPOSED via MF
│       ├── components/
│       │   ├── Layout.tsx          ← App frame (header + sidebar slot + main slot)
│       │   ├── Header.tsx
│       │   └── RemoteErrorBoundary.tsx ← Graceful degradation for remote failures
│       ├── remotes/
│       │   ├── ConversationHistory.tsx ← lazy() + Suspense + ErrorBoundary wrapper
│       │   └── ChatWindow.tsx          ← lazy() + Suspense + ErrorBoundary wrapper
│       └── types/
│           └── remote-modules.d.ts ← TypeScript declarations for remote imports
│
├── conversation-history/           # Remote (port 3001)
│   ├── webpack.config.js           ← MF remote config (exposes + consumes shell)
│   └── src/
│       ├── index.ts                ← Async bootstrap
│       ├── bootstrap.tsx           ← Standalone dev entry
│       ├── ConversationHistory.tsx ← EXPOSED component (consumes shell/store)
│       ├── ConversationItem.tsx
│       ├── MockStoreProvider.tsx   ← Standalone dev mock
│       └── types/shell.d.ts       ← TS declarations for shell/store
│
└── chat-window/                    # Remote (port 3002)
    ├── webpack.config.js           ← MF remote config (exposes + consumes shell)
    └── src/
        ├── index.ts                ← Async bootstrap
        ├── bootstrap.tsx           ← Standalone dev entry
        ├── ChatWindow.tsx          ← EXPOSED component (consumes shell/store)
        ├── MessageList.tsx
        ├── MessageInput.tsx
        ├── MockStoreProvider.tsx   ← Standalone dev mock
        └── types/shell.d.ts       ← TS declarations for shell/store
```

---

## Module Federation Concepts Explained

### 1. The Async Bootstrap Pattern

**File:** `packages/*/src/index.ts`

Every federated app's webpack entry point contains exactly one line:

```ts
import('./bootstrap');
```

This is the most commonly misunderstood pattern in Module Federation. Without it, you get:

> `Uncaught Error: Shared module is not available for eager consumption`

**Why it works:** The dynamic import creates an async boundary. Before webpack executes `bootstrap.tsx`, it must first resolve all shared modules for it — fetching `remoteEntry.js` files and negotiating which singleton version of React and Zustand to use. By the time `ReactDOM.createRoot()` is called, the shared scope is fully initialised.

Without this pattern, your `import React from 'react'` at the top of index.ts is evaluated synchronously — before the shared module negotiation completes.

---

### 2. Shared Singletons

**File:** `packages/*/webpack.config.js` → `shared` block

```js
shared: {
  react: { singleton: true, requiredVersion: '^18.3.0', eager: false },
  'react-dom': { singleton: true, requiredVersion: '^18.3.0', eager: false },
  zustand: { singleton: true, requiredVersion: '^5.0.0', eager: false },
}
```

**`singleton: true`** tells the MF runtime: only ever load one copy of this package, regardless of which app tries to load it first.

This is critical for React. React hooks (`useState`, `useEffect`, etc.) rely on a module-level variable (`ReactCurrentDispatcher`) to track the current render fiber. If the shell and a remote each loaded their own copy of React, hooks called in the remote's components would be pointing at the wrong dispatcher — leading to the classic "Invalid hook call" error.

The same applies to Zustand: if the shell and remotes each had their own Zustand instance, `useChatStore` would return different store instances and state changes would never propagate between apps.

---

### 3. Host and Remote Configuration

**Shell** (`packages/shell/webpack.config.js`) is the **host** — it consumes remotes:

```js
remotes: {
  conversation_history: 'conversation_history@http://localhost:3001/remoteEntry.js',
  chat_window: 'chat_window@http://localhost:3002/remoteEntry.js',
}
```

The format is `<localAlias>@<url>`. The local alias becomes the import prefix:
```ts
import ConvHistory from 'conversation_history/ConversationHistory';
//                       ^^^^^^^^^^^^^^^^^^^^
//                       local alias from remotes config
```

Each remote defines what it **exposes**:
```js
// conversation-history/webpack.config.js
exposes: {
  './ConversationHistory': './src/ConversationHistory',
}
```

The key (`./ConversationHistory`) becomes the import path suffix after the alias.

---

### 4. Bi-Directional Federation

**Files:** `packages/shell/webpack.config.js` exposes, `packages/*/src/types/shell.d.ts`

The shell is the host, but it also acts as a **remote** by exposing its store:

```js
// shell/webpack.config.js
exposes: {
  './store': './src/store/chatStore',
}
```

Both remotes list shell as a remote they consume:

```js
// conversation-history/webpack.config.js
remotes: {
  shell: 'shell@http://localhost:3000/remoteEntry.js',
}
```

And import from it at runtime:

```ts
// conversation-history/src/ConversationHistory.tsx
import { useChatStore } from 'shell/store';
```

This means clicking a conversation in the ConversationHistory remote (port 3001) calls `setActiveConversationId` on the shell's store, and the ChatWindow remote (port 3002) — which subscribes to the same store via the same federation path — re-renders automatically. **No custom events, no prop threading, no global window variables.**

---

### 5. Dynamic Remote Loading (lazy + Suspense)

**Files:** `packages/shell/src/remotes/ConversationHistory.tsx`, `ChatWindow.tsx`

```tsx
const LazyConversationHistory = React.lazy(
  () => import('conversation_history/ConversationHistory')
);

function ConversationHistory() {
  return (
    <RemoteErrorBoundary remoteName="ConversationHistory (port 3001)">
      <Suspense fallback={<SidebarSkeleton />}>
        <LazyConversationHistory />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
```

`React.lazy()` paired with a dynamic import is the standard pattern for loading federated modules. The MF runtime intercepts the import and:
1. Checks if `conversation_history`'s `remoteEntry.js` is already loaded
2. If not, fetches it from `http://localhost:3001/remoteEntry.js`
3. Resolves the `./ConversationHistory` exposed module
4. Returns it as a standard ES module default export

`Suspense` handles the loading state. The skeleton UI is shown until the remote bundle arrives.

---

### 6. Error Boundaries for Remote Resilience

**File:** `packages/shell/src/components/RemoteErrorBoundary.tsx`

If a remote's server is down, the dynamic import rejects. Without an error boundary, this crashes the entire shell app.

`RemoteErrorBoundary` is a React class component (required — functional components cannot be error boundaries) that catches these failures and renders a friendly error panel with a "Retry" button instead.

Try it: start the app, then kill one of the remote dev servers. The shell continues working; the affected slot shows the error state.

---

### 7. TypeScript Declarations for Remote Modules

**Files:** `packages/shell/src/types/remote-modules.d.ts`, `packages/*/src/types/shell.d.ts`

TypeScript has no knowledge of modules resolved at runtime by MF. These `.d.ts` files tell the compiler what shape each federated import has:

```ts
// remote-modules.d.ts (in shell)
declare module 'conversation_history/ConversationHistory' {
  import type { FC } from 'react';
  const ConversationHistory: FC;
  export default ConversationHistory;
}
```

```ts
// shell.d.ts (in remotes)
declare module 'shell/store' {
  export const useChatStore: UseBoundStore<StoreApi<ChatStore>>;
  // ...
}
```

In a team workflow, use [`@module-federation/dts-plugin`](https://module-federation.io/guide/basic/type-prompt.html) to automatically generate and synchronise these declarations from the remote's exposed modules. This demo uses manual declarations to make the mechanism transparent.

---

## How to Add a New Remote

1. **Create the package:**
   ```bash
   mkdir -p packages/my-remote/src/types
   ```

2. **Add `package.json`** — copy from `packages/chat-window/package.json`, change `name`

3. **Add `webpack.config.js`:**
   ```js
   new ModuleFederationPlugin({
     name: 'my_remote',       // must be a valid JS identifier
     filename: 'remoteEntry.js',
     exposes: { './MyComponent': './src/MyComponent' },
     remotes: { shell: 'shell@http://localhost:3000/remoteEntry.js' },
     shared: sharedDependencies,
   })
   ```
   Pick an unused port (e.g. 3003), set `devServer.port` and `output.publicPath`.

4. **Add `src/index.ts`:**
   ```ts
   import('./bootstrap');
   ```

5. **Register it in the shell's `webpack.config.js`:**
   ```js
   remotes: {
     // ...existing...
     my_remote: 'my_remote@http://localhost:3003/remoteEntry.js',
   }
   ```

6. **Add type declarations** in `packages/shell/src/types/remote-modules.d.ts`

7. **Create a lazy wrapper** in `packages/shell/src/remotes/MyComponent.tsx`

8. **Add to the start script** in root `package.json` under `concurrently`

---

## Troubleshooting

### "Shared module is not available for eager consumption"
Your `src/index.ts` has direct imports before the `import('./bootstrap')` dynamic import. Keep `index.ts` to a single line.

### "Invalid hook call"
React is loading twice. Check that `react` and `react-dom` have `singleton: true` in **every** app's webpack config, including the remote that's failing.

### Remote fails to load (CORS error)
Each dev server must have `headers: { 'Access-Control-Allow-Origin': '*' }` in `devServer` config. Check that all three are running.

### White screen with no error
Open DevTools → Network tab. Look for failed requests to `remoteEntry.js`. The remote server may not be running.

### TypeScript error on `import('remote_name/Component')`
Add or update the declaration in `src/types/remote-modules.d.ts`.

---

## Further Reading

- [Module Federation 2.0 Documentation](https://module-federation.io)
- [`@module-federation/enhanced` on npm](https://www.npmjs.com/package/@module-federation/enhanced)
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — deep dive into every concept
- Webpack 5 Module Federation [concept page](https://webpack.js.org/concepts/module-federation/)
