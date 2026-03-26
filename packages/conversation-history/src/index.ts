/**
 * Async Bootstrap Entry Point
 *
 * Same pattern as shell/src/index.ts — see that file for the full explanation.
 * This is required for every federated application, whether host or remote.
 *
 * Even though this app is primarily consumed AS a remote (shell loads it
 * lazily), it also CONSUMES a remote (shell/store). Therefore it also needs
 * this async boundary to ensure shared modules are negotiated before any
 * code in bootstrap.tsx runs.
 */
import('./bootstrap');
