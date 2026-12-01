
import * as Sentry from '@sentry/react';
import { store } from '@app/store/store';
import type { RootState } from '@app/store/store';
import {
  isValidUserId,
  SENTRY_USER_TRACKING_ENABLED,
} from './sentryUtils';

export function getSentryUserId(
  auth: RootState['auth'],
  enabled: boolean
): string | null {
  const { user, isAuthenticated, token } = auth;

  return enabled &&
    isAuthenticated &&
    !!token &&
    isValidUserId(user?.id)
    ? user.id
    : null;
}

type AuthStore = {
  getState: () => { auth: RootState['auth'] };
  subscribe: (listener: () => void) => () => void;
};

export function subscribeSentryUser(
  authStore: AuthStore,
  enabled: boolean,
  setUser: (user: { id: string } | null) => void
): () => void {
  let previousUserId: string | null | undefined;

  const syncUser = () => {
    const userId = getSentryUserId(
      authStore.getState().auth,
      enabled
    );

    if (userId === previousUserId) {
      return;
    }

    previousUserId = userId;

    setUser(userId ? { id: userId } : null);
  };

  syncUser();

  return authStore.subscribe(syncUser);
}

export function initSentryUserSync(): () => void {
  return subscribeSentryUser(
    store,
    SENTRY_USER_TRACKING_ENABLED,
    Sentry.setUser
  );
}
