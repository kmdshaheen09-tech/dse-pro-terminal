import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // Only a page that was already controlled needs a reload when a new worker
  // takes over. On the very first visit clients.claim() also fires this event,
  // and reloading there just delays the launch for no benefit.
  const hadController = Boolean(navigator.serviceWorker.controller);

  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Check for a freshly deployed shell on every launch.
        void reg.update().catch(() => undefined);
      })
      .catch((err) => console.warn('[pwa] service worker skipped:', err));

    // When a new worker takes over, reload once so the fresh shell is used.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      try {
        if (sessionStorage.getItem('dsepro-sw-reloaded')) return;
        sessionStorage.setItem('dsepro-sw-reloaded', '1');
      } catch {
        /* storage optional */
      }
      window.location.reload();
    });
  });
}
