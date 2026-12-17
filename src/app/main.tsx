import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { router } from '@app/router/router.tsx';
import { Provider as ReduxProvider } from 'react-redux';

import '@app/styles/globals.css';
import { store } from '@app/store/store.ts';
import { initFavicon } from '@/shared/helpers/initFavicon';

import '../i18n.js';

const cleanupFavicon = initFavicon();

if (import.meta.hot) {
  import.meta.hot.dispose(cleanupFavicon);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ReduxProvider store={store}>
      <RouterProvider router={router} />
    </ReduxProvider>
  </StrictMode>
);
