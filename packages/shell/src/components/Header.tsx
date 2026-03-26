import React from 'react';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>◈</span>
        <span className={styles.logoText}>AI Chat</span>
      </div>
      <div className={styles.badge}>
        <span className={styles.badgeDot} />
        <span>Module Federation Demo</span>
      </div>
      <div className={styles.model}>
        <span className={styles.modelLabel}>Model</span>
        <span className={styles.modelName}>mock-ai-1.0</span>
      </div>
    </header>
  );
}
