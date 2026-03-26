/**
 * RemoteErrorBoundary — Resilient Remote Loading
 *
 * One of the key resilience requirements in a micro-frontend architecture is
 * graceful degradation. If a remote app's server is down (or the remoteEntry.js
 * fails to load), the shell should not crash — it should display a fallback UI
 * and let the user continue using the rest of the application.
 *
 * React Error Boundaries are the standard mechanism for this. They catch
 * JavaScript errors during rendering in their child tree and render a fallback
 * instead of propagating the error.
 *
 * Module Federation failures manifest as JavaScript errors (typically network
 * errors or module-not-found errors) when the dynamic import in React.lazy()
 * rejects. The Error Boundary catches these.
 *
 * Usage (see packages/shell/src/remotes/):
 *   <RemoteErrorBoundary remoteName="ConversationHistory">
 *     <Suspense fallback={<Skeleton />}>
 *       <LazyRemoteComponent />
 *     </Suspense>
 *   </RemoteErrorBoundary>
 */

import React, { Component, ReactNode, ErrorInfo } from 'react';
import styles from './RemoteErrorBoundary.module.css';

interface Props {
  children: ReactNode;
  /** Display name for the remote — used in the error message */
  remoteName: string;
  /** Optional custom fallback. Defaults to a styled error panel. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class RemoteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In production, send this to your error tracking service (Sentry, etc.)
    console.error(`[RemoteErrorBoundary] ${this.props.remoteName} failed to load:`, error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className={styles.errorContainer}>
          <div className={styles.errorIcon}>⚠</div>
          <p className={styles.errorTitle}>
            {this.props.remoteName} is unavailable
          </p>
          <p className={styles.errorDetail}>
            This module failed to load. Make sure the remote server is running.
          </p>
          {this.state.error && (
            <pre className={styles.errorCode}>
              {this.state.error.message}
            </pre>
          )}
          <button
            className={styles.retryButton}
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
