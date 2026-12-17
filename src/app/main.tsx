import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { Provider as ReduxProvider } from 'react-redux';
import * as Sentry from '@sentry/react';

import '@app/styles/globals.css';

import { createAppRouter } from '@app/router/router.tsx';
import { store } from '@app/store/store.ts';
import { initSentry } from '@app/config/sentry.ts';
import { initSentryUserSync } from '@app/config/sentryUser.ts';
import { initFavicon } from '@/shared/helpers/initFavicon';

import '../i18n.js';

initSentry();

const cleanupFavicon = initFavicon();
const unsubscribeSentryUser = initSentryUserSync();

const router = createAppRouter();

if (import.meta.hot) {
  import.meta.hot.dispose(unsubscribeSentryUser);
  import.meta.hot.dispose(cleanupFavicon);
}

createRoot(document.getElementById('root')!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <ReduxProvider store={store}>
      <RouterProvider router={router} />
    </ReduxProvider>
  </StrictMode>
);