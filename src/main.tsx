import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import 'leaflet/dist/leaflet.css';
import './index.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workerUrl = new URL('./sw.js', new URL(import.meta.env.BASE_URL, document.baseURI));
  navigator.serviceWorker.register(workerUrl).catch(() => {
    // The UI reports readiness only after the worker verifies its cache.
  });
}

createRoot(document.getElementById('root')!).render(<App />);
