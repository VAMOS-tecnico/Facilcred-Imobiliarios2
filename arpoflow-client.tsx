import { StrictMode, startTransition, useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import { hydrateStart } from '@tanstack/react-start/client';
import { setNonce } from 'get-nonce';

// O Radix usa o nonce da página ao travar a rolagem em diálogos.
const nonce = document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content;
if (nonce) setNonce(nonce);

// Voltar antes da hidratação pode manter o HTML da rota anterior.
const navigation = performance.getEntriesByType('navigation')[0];
const path = new URL(navigation?.name || location.href).pathname;
let stale = path !== location.pathname;
let ready = false;
function onPop(event: PopStateEvent) {
  if (path === location.pathname) return;
  event.stopImmediatePropagation();
  stale = true;
  if (ready) location.reload();
}

function App() {
  // A raiz pode montar antes de o Suspense da rota exibir o primeiro quadro.
  useEffect(() => {
    requestAnimationFrame(() => {
      window.removeEventListener('popstate', onPop, true);
      if (!stale && window.parent !== window) window.dispatchEvent(new Event('arpoflow:hydrated'));
    });
  }, []);
  return <RouterProvider router={router} />;
}

window.addEventListener('popstate', onPop, true);
const router = await hydrateStart();
ready = true;
if (stale) location.reload();
else startTransition(() => {
  hydrateRoot(document, <StrictMode><App /></StrictMode>);
});
