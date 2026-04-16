const isDev = __DEV__;

// Production error reporting hook — wire up Sentry here when ready:
// import * as Sentry from '@sentry/react-native';
// function reportToSentry(tag: string, message: string, error?: unknown) {
//   Sentry.withScope((scope) => {
//     scope.setTag('module', tag);
//     if (error instanceof Error) Sentry.captureException(error);
//     else Sentry.captureMessage(`${tag}: ${message}`);
//   });
// }

export function logWarn(tag: string, message: string, error?: unknown): void {
  if (isDev) {
    console.warn(`[${tag}]`, message, error ?? '');
  }
}

export function logError(tag: string, message: string, error?: unknown): void {
  if (isDev) {
    console.error(`[${tag}]`, message, error ?? '');
  }
  // Uncomment when Sentry is configured:
  // reportToSentry(tag, message, error);
}
