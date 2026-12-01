import type {
  Breadcrumb,
  StackFrame,
  ErrorEvent,
} from '@sentry/react';

import {
  isValidUserId,
  SENTRY_USER_TRACKING_ENABLED,
} from './sentryUtils';


export function sanitizeMessage(message: string): string {
  if (message.startsWith('Cannot read properties of')) {
    return 'Cannot read properties of a value';
  }

  if (message.startsWith('Cannot set properties of')) {
    return 'Cannot set properties of a value';
  }

  if (
    message === 'Failed to fetch' ||
    message === 'Network Error'
  ) {
    return 'Network request failed';
  }

  const allowedMessages = [
    'Maximum call stack size exceeded',
    'API server error',
    'API rate limit exceeded',
    'API network error',
    'API parsing error',
    'API timeout error',
  ];

  if (allowedMessages.includes(message)) {
    return message;
  }

  return 'Error message removed for privacy';
}


const staticRoutes = [
  '/',
  '/offers/new',
  '/favorites',
  '/genres',
  '/forgot-password',
  '/verification-code',
  '/update-password',
  '/search',
  '/sign-in',
  '/login',
  '/sign-up',
  '/privacy-policy',
  '/user-agreement',
  '/chats',
  '/profile',
  '/my-announcements',
  '/orders',
];

export function sanitizeUrl(url: string): string {
  try {
    const parsedUrl = new URL(url, window.location.origin);
    const pathname = parsedUrl.pathname;

    if (staticRoutes.includes(pathname)) {
      return pathname;
    }

    if (/^\/offers\/[^/]+\/edit$/.test(pathname)) {
      return '/offers/:offerId/edit';
    }

    if (/^\/offers\/[^/]+$/.test(pathname)) {
      return '/offers/:offerId';
    }

    if (/^\/genres\/[^/]+$/.test(pathname)) {
      return '/genres/:genre';
    }

    if (/^\/chats\/[^/]+$/.test(pathname)) {
      return '/chats/:chatId';
    }

    return '/unknown-route';
  } catch {
    return '/unknown-route';
  }
}

export function getClientContext() {
  const userAgent = navigator.userAgent;

  const browsers = [
    { name: 'Edge', pattern: /Edg\/(\d+)/ },
    { name: 'Opera', pattern: /OPR\/(\d+)/ },
    { name: 'Firefox', pattern: /(?:Firefox|FxiOS)\/(\d+)/ },
    { name: 'Chrome', pattern: /(?:Chrome|CriOS)\/(\d+)/ },
    { name: 'Safari', pattern: /Version\/(\d+).*Safari/ },
  ];

  let browserName = 'Unknown';
  let browserVersion = 'Unknown';

  for (const browser of browsers) {
    const match = userAgent.match(browser.pattern);

    if (match) {
      browserName = browser.name;
      browserVersion = match[1];
      break;
    }
  }

  let osName = 'Unknown';

  if (/Windows/i.test(userAgent)) {
    osName = 'Windows';
  } else if (/Android/i.test(userAgent)) {
    osName = 'Android';
  } else if (/iPhone|iPad|iPod/i.test(userAgent)) {
    osName = 'iOS';
  } else if (/Macintosh|Mac OS/i.test(userAgent)) {
    osName = 'macOS';
  } else if (/Linux/i.test(userAgent)) {
    osName = 'Linux';
  }

  const deviceType =
    /iPad|Tablet/i.test(userAgent) ||
    (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent))
      ? 'Tablet'
      : /Mobile|iPhone|iPod/i.test(userAgent)
        ? 'Mobile'
        : osName === 'Unknown'
          ? 'Unknown'
          : 'Desktop';

  return {
    browser: {
      name: browserName,
      version: browserVersion,
    },
    os: {
      name: osName,
    },
    device: {
      family: deviceType,
    },
  };
}

const allowedMethods = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
];

export function sanitizeBreadcrumb(
  breadcrumb: Breadcrumb
): Breadcrumb | null {
  if (
    breadcrumb.category !== 'fetch' &&
    breadcrumb.category !== 'xhr'
  ) {
    return null;
  }

  const method = breadcrumb.data?.method;
  const statusCode = breadcrumb.data?.status_code;

  return {
    timestamp:
      typeof breadcrumb.timestamp === 'number' &&
      Number.isFinite(breadcrumb.timestamp)
        ? breadcrumb.timestamp
        : undefined,

    category: breadcrumb.category,
    type: 'http',

    data: {
      method:
        typeof method === 'string' &&
        allowedMethods.includes(method)
          ? method
          : 'UNKNOWN',

      status_code:
        typeof statusCode === 'number' &&
        Number.isInteger(statusCode) &&
        statusCode >= 100 &&
        statusCode <= 599
          ? statusCode
          : undefined,
    },
  };
}

export function sanitizeBreadcrumbs(
  breadcrumbs: Breadcrumb[] = []
): Breadcrumb[] {
  return breadcrumbs
    .map(sanitizeBreadcrumb)
    .filter(
      (breadcrumb): breadcrumb is Breadcrumb =>
        breadcrumb !== null
    );
}

function sanitizeFramePath(
  value: string | undefined
): string | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value, window.location.origin);

    if (url.origin !== window.location.origin) {
      return undefined;
    }

    const allowedPath =
      /^\/(?:src|assets|node_modules)\/[a-zA-Z0-9_./@-]+\.(?:js|jsx|ts|tsx|mjs|cjs)$/;

    if (!allowedPath.test(url.pathname)) {
      return undefined;
    }

    return `${url.origin}${url.pathname}`;
  } catch {
    return undefined;
  }
}

export function sanitizeStackFrame(
  frame: StackFrame
): StackFrame {
  return {
    filename: sanitizeFramePath(frame.filename),
    abs_path: sanitizeFramePath(frame.abs_path),

    function: '?',

    lineno:
      typeof frame.lineno === 'number' &&
      Number.isSafeInteger(frame.lineno) &&
      frame.lineno > 0
        ? frame.lineno
        : undefined,

    colno:
      typeof frame.colno === 'number' &&
      Number.isSafeInteger(frame.colno) &&
      frame.colno >= 0
        ? frame.colno
        : undefined,

    in_app:
      typeof frame.in_app === 'boolean'
        ? frame.in_app
        : undefined,
  };
}

const allowedErrorTypes = [
  'Error',
  'TypeError',
  'ReferenceError',
  'SyntaxError',
  'RangeError',
  'URIError',
  'EvalError',
  'AggregateError',
];

const allowedMechanisms = [
  'generic',
  'auto.browser.global_handlers.onerror',
  'auto.browser.global_handlers.onunhandledrejection',
  'auto.browser.browserapierrors.setTimeout',
  'auto.browser.browserapierrors.setInterval',
  'auto.browser.browserapierrors.requestAnimationFrame',
];

export function sanitizeEvent(
  event: ErrorEvent
): ErrorEvent {
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: 'javascript',
    level: 'error',
    environment: event.environment,
    release: event.release,

    message: event.message
      ? sanitizeMessage(event.message)
      : undefined,

    request: {
      url: sanitizeUrl(window.location.href),
    },

    user:
      SENTRY_USER_TRACKING_ENABLED &&
      isValidUserId(event.user?.id)
        ? { id: event.user.id }
        : undefined,


    debug_meta: event.debug_meta
      ? {
          images: event.debug_meta.images?.flatMap((image) => {
            if (
              image.type !== 'sourcemap' ||
              !isValidUserId(image.debug_id) ||
              typeof image.code_file !== 'string' ||
              sanitizeFramePath(image.code_file) !== image.code_file
            ) {
              return [];
            }

            return [
              {
                type: 'sourcemap' as const,
                debug_id: image.debug_id,
                code_file: image.code_file,
              },
            ];
          }),
        }
      : undefined,


    contexts: getClientContext(),

    breadcrumbs: sanitizeBreadcrumbs(
      event.breadcrumbs
    ),

    exception: event.exception
      ? {
          values: event.exception.values?.map(
            (exception) => ({
              type:
                exception.type &&
                allowedErrorTypes.includes(exception.type)
                  ? exception.type
                  : 'Error',

              value: exception.value
                ? sanitizeMessage(exception.value)
                : undefined,

              stacktrace: exception.stacktrace
                ? {
                    frames:
                      exception.stacktrace.frames?.map(
                        sanitizeStackFrame
                      ),
                  }
                : undefined,

              mechanism: exception.mechanism
                ? {
                    type: allowedMechanisms.includes(
                      exception.mechanism.type
                    )
                      ? exception.mechanism.type
                      : 'generic',

                    handled:
                      typeof exception.mechanism.handled ===
                      'boolean'
                        ? exception.mechanism.handled
                        : undefined,
                  }
                : undefined,
            })
          ),
        }
      : undefined,
  };
}
