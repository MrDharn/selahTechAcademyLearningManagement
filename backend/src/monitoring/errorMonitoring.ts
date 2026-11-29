import { environmentConfiguration } from '../configuration/environmentConfiguration';
import { scrubSensitiveDataFromErrorEvent } from '../rules/sensitiveDataScrubbingRules';

/**
 * Optional error monitoring with Sentry. It is only switched on when SENTRY_DSN is set, and the Sentry package is loaded
 * only then, so local development and tests are unaffected. Only unexpected server errors (HTTP 500) are reported:
 * wrong passwords, validation errors and "not found" are normal and would just be noise.
 */
type SentryModule = typeof import('@sentry/node');
let sentryModule: SentryModule | null = null;

export async function initializeErrorMonitoring(): Promise<void> {
  if (!environmentConfiguration.sentryDataSourceName) return;
  try {
    sentryModule = await import('@sentry/node');
    sentryModule.init({
      dsn: environmentConfiguration.sentryDataSourceName,
      environment: environmentConfiguration.nodeEnvironment,
      tracesSampleRate: 0, // errors only; performance tracing is off to stay inside the free plan
      sendDefaultPii: false,
      beforeSend: (errorEvent) => scrubSensitiveDataFromErrorEvent(errorEvent as never) as never,
    });
    console.log('Error monitoring (Sentry) is on.');
  } catch (monitoringSetupError) {
    // Monitoring must never stop the application from starting.
    sentryModule = null;
    console.error('Could not start error monitoring:', monitoringSetupError);
  }
}

export function reportUnexpectedError(caughtError: unknown, context: { httpMethod?: string; routePath?: string }): void {
  if (!sentryModule) return;
  sentryModule.withScope((scope) => {
    if (context.httpMethod) scope.setTag('http_method', context.httpMethod);
    if (context.routePath) scope.setTag('route', context.routePath);
    sentryModule?.captureException(caughtError);
  });
}

/** Sends anything still queued before the process exits. */
export async function flushErrorMonitoring(): Promise<void> {
  if (sentryModule) await sentryModule.flush(2000).catch(() => undefined);
}
