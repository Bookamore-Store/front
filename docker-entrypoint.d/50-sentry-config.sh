#!/bin/sh
set -eu

jq -n \
  --arg dsn "${SENTRY_DSN:-}" \
  --arg environment "${SENTRY_ENVIRONMENT:-}" \
  --arg sampleRate "${SENTRY_TRACES_SAMPLE_RATE:-}" \
  '{
    SENTRY_DSN: $dsn,
    SENTRY_ENVIRONMENT: $environment,
    SENTRY_TRACES_SAMPLE_RATE: $sampleRate
  }' | sed '1s/^/window.__ENV__ = /;$s/$/;/' \
  > /usr/share/nginx/html/env-config.js