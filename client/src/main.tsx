import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

// Keep an open prayer undisturbed, but make a waiting PWA update visible and user-controlled.
function showServiceWorkerUpdate(registration: ServiceWorkerRegistration) {
  const waiting = registration.waiting;
  if (!waiting || document.getElementById('rosarium-update-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'rosarium-update-banner';
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;inset:auto 16px 16px;z-index:9999;display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:560px;margin:0 auto;padding:12px 14px;border:1px solid #c9a453;border-radius:12px;background:#100e0c;color:#f3e9d4;box-shadow:0 8px 28px #0009;font:500 14px/1.4 Inter,system-ui,sans-serif';

  const message = document.createElement('span');
  message.textContent = 'Uma nova versão do Rosarium está disponível.';

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Atualizar agora';
  button.setAttribute('aria-label', 'Atualizar o Rosarium');
  button.style.cssText = 'border:0;border-radius:8px;background:#c9a453;color:#100e0c;padding:9px 12px;font-weight:700;cursor:pointer;white-space:nowrap';
  button.addEventListener('click', () => {
    button.disabled = true;
    button.textContent = 'Atualizando…';
    waiting.postMessage({ type: 'SKIP_WAITING' });
  });

  banner.append(message, button);
  document.body.append(banner);
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(registration => {
      if (registration.waiting) showServiceWorkerUpdate(registration);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            showServiceWorkerUpdate(registration);
          }
        });
      });
      registration.update().catch(() => {});
    }).catch(err => console.warn('PWA registration unavailable', err));
  });
}
