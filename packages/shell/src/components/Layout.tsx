/**
 * Layout — Shell-Owned Application Frame
 *
 * The shell owns the overall page layout: the persistent header, the sidebar
 * slot, and the main content slot. The actual content of each slot comes from
 * federated remotes (see App.tsx).
 *
 * This separation of concerns is a core tenet of micro-frontend architecture:
 *   - The shell is responsible for STRUCTURE and COMPOSITION
 *   - The remotes are responsible for DOMAIN LOGIC and UI within their slot
 *
 * The shell doesn't know or care what the remotes render — it only knows
 * WHERE to render them.
 */

import React, { ReactNode } from 'react';
import { Header } from './Header';
import styles from './Layout.module.css';

interface LayoutProps {
  sidebar: ReactNode;
  main: ReactNode;
}

export function Layout({ sidebar, main }: LayoutProps) {
  return (
    <div className={styles.root}>
      <Header />
      <div className={styles.body}>
        <aside className={styles.sidebar}>{sidebar}</aside>
        <main className={styles.main}>{main}</main>
      </div>
    </div>
  );
}
