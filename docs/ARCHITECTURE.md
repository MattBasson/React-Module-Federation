# Architecture Deep Dive

This document is the technical companion to the README. It explains the *why* behind each architectural decision in depth.

---

## 1. Federation Topology and Data Flow

### Topology

```
                    ┌─────────────────────────────────┐
                    │          Shell (Host)             │
                    │             :3000                 │
                    │  ┌─────────────────────────────┐ │
                    │  │  chatStore.ts (Zustand)      │ │
                    │  │  exposed as ./store          │ │
                    │  └──────────┬──────────┬────────┘ │
                    │             │          │           │
                    └─────────────┼──────────┼───────────┘
                                  │          │
               ┌──────────────────┘          └──────────────────┐
               │ shell/store                    shell/store       │
               ▼ (import at runtime)            ▼ (import at runtime)
  ┌────────────────────────────┐   ┌────────────────────────────┐
  │  conversation-history       │   │  chat-window               │
  │      Remote :3001          │   │      Remote :3002          │
  │                            │   │                            │
  │  exposes:                  │   │  exposes:                  │
  │    ./ConversationHistory   │   │    ./ChatWindow            │
  └────────────────────────────┘   └────────────────────────────┘
               ▲                                ▲
               │ lazy import                    │ lazy import
               └──────────────┬─────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │      Shell App.tsx   │
                    │  (composes remotes)  │
                    └─────────────────────┘
```

### Data Flow for "User clicks a conversation"

1. User clicks a `ConversationItem` in the `conversation-history` remote
2. `ConversationItem.onClick` calls `setActiveConversationId(id)` from `useChatStore`
3. `useChatStore` is imported from `shell/store` — this is the shell's Zustand store instance
4. Zustand updates the store and notifies all subscribers
5. `ChatWindow` in the `chat-window` remote subscribes to `getActiveConversation()` via `useChatStore`
6. `ChatWindow` re-renders with the new conversation's messages
7. The shell's `App.tsx` may also re-render if it subscribes to any store slice

All of this happens through the shared Zustand store with no direct communication between the two remotes.

---

## 2. Why Bi-Directional Federation for State Sharing

There are several patterns for sharing state across federated modules:

| Pattern | Pros | Cons |
|---------|------|------|
| URL/routing as state | No dependencies, bookmarkable | Limited to routing-level state |
| Custom events on `window` | Simple, no deps | Untyped, fragile, imperative |
| Shared npm package | Type-safe, version-controlled | Requires publishing, sync overhead |
| Federated store (this demo) | Type-safe, reactive, single source | Host must be running for remotes |
| React Context threading | Simple for shallow trees | Prop threading at composition boundaries |

**Why the federated store pattern:**

When the host owns the authoritative state and both remotes need to read and write it, the cleanest solution is to federate the store itself. The remotes get a direct reference to the host's store instance — not a copy, not a message-passing layer — the actual instance.

This pattern works because:
- Zustand is configured as a **shared singleton** (same runtime copy across all apps)
- The store module is **exposed from a single source** (shell), so there's only one store object
- Remotes import it at runtime via `shell/store`, getting the same object reference

**Trade-off:** Remotes have a runtime dependency on the shell. If the shell isn't running, `import('shell/store')` will fail. The `RemoteErrorBoundary` handles this gracefully in development, but in production you must ensure the shell is always deployed before the remotes.

---

## 3. Why `singleton: true` Matters

Consider what happens without `singleton: true` for React:

```
shell/node_modules/react         → loaded as chunk A (v18.3.1)
conversation-history/node_modules/react → loaded as chunk B (v18.3.0)
```

Both chunks exist in the browser. When `ConversationHistory` renders:
- It calls `useState` from chunk B
- But the render is being orchestrated by the React fiber in chunk A
- The fiber dispatcher (chunk A's `ReactCurrentDispatcher`) is not the one that chunk B's `useState` is pointing at
- Result: "Invalid hook call. Hooks can only be called inside of a function component."

With `singleton: true`:

```
shell/node_modules/react → loaded as chunk A (v18.3.1, wins — loaded first)
conversation-history: "I need react@^18.3.0, shell already has 18.3.1 which satisfies" → uses chunk A
```

Only one React exists. All hooks point at the same dispatcher. Everything works.

**The `requiredVersion` field** triggers a console warning (not an error) if the loaded singleton version doesn't satisfy the consuming app's requirement. This surfaces version drift during development before it becomes a production problem.

---

## 4. The Async Bootstrap Pattern In Depth

### What webpack does with shared modules

When webpack builds a federated app, it generates a bootstrap chunk and a shared module registry. The process is:

1. **Build time:** webpack scans all `shared` entries and marks them as potentially shared
2. **Runtime init:** when the app loads, webpack's federation runtime initialises a "shared scope" — a registry mapping package names to loaded module instances
3. **Negotiation:** before any app code runs, the runtime must check whether required shared modules are already in scope (loaded by another app) or need to be loaded fresh

Step 3 is **asynchronous** — it involves network requests to fetch other apps' `remoteEntry.js` manifests.

### The problem with synchronous imports

If your entry point has:

```ts
// index.ts  ← webpack entry
import React from 'react';  // ← synchronous, evaluated immediately
import ReactDOM from 'react-dom/client';
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
```

Webpack sees that `react` needs to be shared. But the negotiation hasn't happened yet — webpack hasn't loaded the remote manifests to know which version to use. If you configured `eager: false` (the default), webpack can't provide the module synchronously and throws the error.

### The solution

```ts
// index.ts
import('./bootstrap');  // ← dynamic import = async boundary
```

```ts
// bootstrap.tsx  ← loaded AFTER shared scope is initialised
import React from 'react';
import ReactDOM from 'react-dom/client';
// ...
```

The dynamic import tells webpack: "don't execute bootstrap.tsx until all shared modules it needs are ready." Webpack inserts the async initialisation logic before executing the module. By the time `bootstrap.tsx` runs, the shared scope is fully set up.

### Why every app needs this

Even remotes need the async boundary — not just hosts. If a remote also consumes shared modules (which all three apps here do: React, Zustand), the same initialisation requirement applies.

---

## 5. `remoteEntry.js` — The Federation Contract

Each federated app builds a `remoteEntry.js` file. This file:

1. **Declares what the app exposes** — a registry of `{ exposedPath: () => Promise<module> }`
2. **Declares what shared modules it has** — `{ packageName: { version, get: () => Promise<module> } }`
3. **Bootstraps the federation runtime** for this app

When the shell does `import('conversation_history/ConversationHistory')`:

1. MF runtime fetches `http://localhost:3001/remoteEntry.js`
2. Parses the exposed modules registry to find `./ConversationHistory`
3. Merges the remote's shared modules into the shared scope (deduplicating against what's already loaded)
4. Calls the factory function for `./ConversationHistory` to load the actual component chunk
5. Returns the module to `React.lazy()` which resolves the promise

The `filename: 'remoteEntry.js'` in webpack config controls this file's name. It's referenced in the host's `remotes` config URL.

---

## 6. Error Resilience Strategy

The error handling strategy has three layers:

```
Layer 1: Network/Load errors
  → Caught by React.lazy() promise rejection
  → Propagates to nearest Error Boundary
  → RemoteErrorBoundary shows graceful UI

Layer 2: Render errors (runtime JavaScript errors in remote components)
  → Caught by React Error Boundary during render phase
  → RemoteErrorBoundary catches these too

Layer 3: Store errors (shell/store unavailable)
  → If shell is down, shell/store import fails
  → This is a load error → Layer 1 handles it
```

The `RemoteErrorBoundary` component:
- Must be a **class component** (React requirement for `componentDidCatch` / `getDerivedStateFromError`)
- Wraps each lazy remote independently — failure in one slot doesn't cascade
- Provides a "Retry" button that resets the error state, causing `React.lazy()` to attempt the import again
- In production, `componentDidCatch` is the right place to call your error tracking service (Sentry, Datadog, etc.)

---

## 7. TypeScript Integration

### The type declaration gap

Module Federation is a **runtime** mechanism. TypeScript operates at **build time**. The gap between them: TypeScript cannot statically analyse modules that don't exist on disk.

Three approaches to bridge this gap:

**A. Manual declarations (this demo)**

Manually write `.d.ts` files declaring the shape of each remote module. Simple, transparent, works immediately. Downside: declarations can drift from the actual implementation.

**B. `@module-federation/dts-plugin`**

Automatically generates type declarations from the remote's exposed modules and syncs them to consuming apps. Best for teams — zero drift, automatic updates. Adds build complexity.

**C. Shared types npm package**

Extract shared interfaces into a dedicated npm package (`@my-org/shared-types`). Both the remote (implementation) and consumers (declarations) import from it. Works well for stable APIs.

This demo uses approach A to make the mechanism visible. The declaration files are in:
- `packages/shell/src/types/remote-modules.d.ts` — declares remote components
- `packages/*/src/types/shell.d.ts` — declares `shell/store` exports

### TypeScript module resolution for federation

The `moduleResolution: "bundler"` in `tsconfig.json` is important for MF 2.0. It tells TypeScript to use bundler-style resolution, which correctly handles the bare specifier imports like `conversation_history/ConversationHistory` (as opposed to Node resolution which would look for a file).

---

## 8. Performance Considerations

### Code splitting

Each remote is a separate webpack build, so each produces separate JS chunks. The shell only loads a remote's JavaScript when it's first rendered (lazy loading). If a user never scrolls to a part of the UI served by a remote, that remote's code is never downloaded.

### Shared module deduplication

With `singleton: true`, React is downloaded exactly once — even though three webpack builds all list it as a dependency. Without MF, embedding all three apps in one build would also deduplicate React, but you'd lose independent deployability.

### Build-time vs runtime composition

Module Federation composes at **runtime** (in the browser). This has one performance implication: the first time a remote component renders, there's a network round-trip to fetch its `remoteEntry.js` and then its component chunks. Subsequent renders use the cached chunks.

In production, mitigate this with:
- **HTTP/2** — parallel requests for remoteEntry files
- **Preloading** — `<link rel="prefetch">` for remote entry URLs
- **CDN with long cache headers** for remote chunks (version the `output.publicPath`)

---

## 9. Independent Deployability

A core promise of micro-frontends is that teams can deploy independently. Module Federation supports this:

- The shell references remotes by URL, not by filesystem path
- Changing a remote's URL in the shell's webpack config (or loading it from an environment variable) is all that's needed to point to a new deployment
- Remotes don't need to be redeployed when the shell changes (and vice versa), as long as the `exposes` API stays compatible

In production, externalise the remote URLs:

```js
// shell/webpack.config.js
remotes: {
  conversation_history: `conversation_history@${process.env.CONV_HISTORY_URL}/remoteEntry.js`,
  chat_window: `chat_window@${process.env.CHAT_WINDOW_URL}/remoteEntry.js`,
}
```

This lets you promote remote deployments through environments without rebuilding the shell.
