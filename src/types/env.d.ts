export {};

declare global {
  interface Window {
    __ENV__?: {
      SENTRY_DSN?: string;
      SENTRY_ENVIRONMENT?: string;
      SENTRY_TRACES_SAMPLE_RATE?: string;
    };
  }
}