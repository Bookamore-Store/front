
import * as Sentry from '@sentry/react';

import { isRejectedWithValue } from '@reduxjs/toolkit';
import type { Middleware } from '@reduxjs/toolkit';

const allowedApiReducers = new Set([
  'authApi',
  'booksApi',
  'chatsApi',
  'favoritesApi',
  'genresApi',
  'imagesApi',
  'offerApi',
  'userApi',
]);

function getApiErrorMessage(
  error: unknown
): string | null {
  if (
    typeof error !== 'object' ||
    error === null ||
    !('status' in error)
  ) {
    return null;
  }

  const status = error.status;

  if (typeof status === 'number') {
    if (
      Number.isInteger(status) &&
      status >= 500 &&
      status <= 599
    ) {
      return 'API server error';
    }

    if (status === 429) {
      return 'API rate limit exceeded';
    }

    return null;
  }

  switch (status) {
    case 'FETCH_ERROR':
      return 'API network error';

    case 'PARSING_ERROR':
      return 'API parsing error';

    case 'TIMEOUT_ERROR':
      return 'API timeout error';

    default:
      return null;
  }
}

export const sentryErrorMiddleware: Middleware =
  () => (next) => (action) => {
    const result = next(action);

    if (!isRejectedWithValue(action)) {
      return result;
    }

    const [reducerPath, operation, lifecycle] =
      action.type.split('/');

    if (
      !allowedApiReducers.has(reducerPath) ||
      !['executeQuery', 'executeMutation'].includes(operation) ||
      lifecycle !== 'rejected'
    ) {
      return result;
    }

    const message = getApiErrorMessage(action.payload);

    if (message) {
      Sentry.captureException(new Error(message));
    }

    return result;
  };
