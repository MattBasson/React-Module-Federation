/**
 * Async Bootstrap Entry Point
 *
 * This file contains only a single dynamic import. That single line is one of
 * the most important patterns in Module Federation — and one of the most
 * misunderstood.
 *
 * WHY IS THIS NECESSARY?
 * ─────────────────────
 * When webpack builds a federated app, it generates a shared module registry.
 * Before any application code can run, the MF runtime needs to:
 *   1. Fetch the remote app manifest files (remoteEntry.js)
 *   2. Negotiate which version of each shared dependency to use
 *   3. Make the winning version available in the shared scope
 *
 * This negotiation is ASYNCHRONOUS. If you put your React render call directly
 * in index.ts, webpack would try to execute it synchronously — before the
 * shared React module has been resolved. You'd get the infamous error:
 *
 *   "Uncaught Error: Shared module is not available for eager consumption"
 *
 * The dynamic `import('./bootstrap')` creates an async boundary. Webpack
 * sees this and knows it must resolve all shared modules for `bootstrap.tsx`
 * BEFORE executing it. By the time React.createRoot() is called, the shared
 * React singleton is fully initialized.
 *
 * This is the ONLY file that should never have any imports of its own.
 */
import('./bootstrap');
