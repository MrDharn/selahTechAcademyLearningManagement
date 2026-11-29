/**
 * Optional browser error monitoring (Sentry). Switched on only when the site was built with VITE_SENTRY_DSN.
 * Web addresses are stripped of their query string and hash before sending, because they can hold password-reset tokens.
 */
type SentryReactModule = typeof import('@sentry/react');
let sentryModule: SentryReactModule | null = null;

function removeQueryAndHash(webAddress: string | undefined): string | undefined {
  return webAddress?.split('#')[0].split('?')[0];
}

export async function initializeBrowserErrorMonitoring(): Promise<void> {
  const dataSourceName = import.meta.env.VITE_SENTRY_DSN;
  if (!dataSourceName) return;
  try {
    sentryModule = await import('@sentry/react');
    sentryModule.init({
      dsn: dataSourceName,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0,
      sendDefaultPii: false,
      beforeSend: (errorEvent) => {
        if (errorEvent.request?.url) errorEvent.request.url = removeQueryAndHash(errorEvent.request.url);
        delete errorEvent.user;
        return errorEvent;
      },
      beforeBreadcrumb: (breadcrumb) => {
        if (breadcrumb.data?.url) breadcrumb.data.url = removeQueryAndHash(String(breadcrumb.data.url));
        if (breadcrumb.data?.to) breadcrumb.data.to = removeQueryAndHash(String(breadcrumb.data.to));
        if (breadcrumb.data?.from) breadcrumb.data.from = removeQueryAndHash(String(breadcrumb.data.from));
        return breadcrumb;
      },
    });
  } catch {
    sentryModule = null; // monitoring must never break the site
  }
}

export function reportBrowserError(caughtError: unknown): void {
  sentryModule?.captureException(caughtError);
}
