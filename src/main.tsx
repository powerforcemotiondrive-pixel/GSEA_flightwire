import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker for offline in-flight caching and PWA installability (HTTP/HTTPS only)
if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // Offline precache complete
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
