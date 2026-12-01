import * as Sentry from '@sentry/react';
import { useEffect } from 'react';
import {
  useLocation,
  useNavigationType,
  createRoutesFromChildren,
  matchRoutes,
} from 'react-router';

import {
  sanitizeBreadcrumb,
  sanitizeEvent,
} from './sentryPrivacy';

import {
  resolveTracesSampleRate,
  sanitizePerformanceSpan,
  sanitizePerformanceRoute,
} from './sentryPerformance';

export function initSentry(): void {
  const sentryDsn =
    window.__ENV__?.SENTRY_DSN ||
    import.meta.env.VITE_SENTRY_DSN;

  const sentryEnvironment =
    window.__ENV__?.SENTRY_ENVIRONMENT ||
    import.meta.env.VITE_SENTRY_ENVIRONMENT ||
    import.meta.env.MODE;

  const rawTracesSampleRate =
    window.__ENV__?.SENTRY_TRACES_SAMPLE_RATE ||
    import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE;

  const tracesSampleRate =
    resolveTracesSampleRate(rawTracesSampleRate);

  if (!sentryDsn) {
    return;
  }

  Sentry.init({
    dsn: sentryDsn,
    environment: sentryEnvironment,

    release:
      import.meta.env.VITE_SENTRY_RELEASE || undefined,

    sampleRate: 1.0,

    tracesSampleRate,
    traceLifecycle: 'stream',

    sendClientReports: false,

    integrations: (integrations) => [
      ...integrations.filter(
        (integration) =>
          integration.name !== 'BrowserSession'
      ),

      ...(tracesSampleRate > 0
        ? [
            Sentry.reactRouterBrowserTracingIntegration({
              useEffect,
              useLocation,
              useNavigationType,
              createRoutesFromChildren,
              matchRoutes,

              beforeStartSpan: (options) => ({
                ...options,
                name: sanitizePerformanceRoute(
                  options.name
                ),
              }),
            }),
          ]
        : []),
    ],

    transport: (options) => {
      const transport = Sentry.makeFetchTransport(options);

      return {
        send: async (envelope) => {
          const trace = envelope[0].trace;

          if (
            trace &&
            typeof trace === 'object' &&
            'transaction' in trace &&
            typeof trace.transaction === 'string'
          ) {
            trace.transaction = sanitizePerformanceRoute(
              trace.transaction
            );
          }

          return transport.send(envelope);
        },

        flush: (timeout) => transport.flush(timeout),
      };
    },

    tracePropagationTargets: [],

    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    },

    beforeBreadcrumb: sanitizeBreadcrumb,

    beforeSend: sanitizeEvent,

    beforeSendSpan: sanitizePerformanceSpan,
  });
}