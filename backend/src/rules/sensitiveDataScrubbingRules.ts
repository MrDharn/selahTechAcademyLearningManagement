/**
 * Error reports must never contain passwords, tokens or payment data. This pure function removes them from a Sentry-style
 * event before it leaves the server. (Kept free of the Sentry package so it can be tested on its own.)
 */
export interface ScrubbableErrorEvent {
  request?: {
    headers?: Record<string, unknown>;
    cookies?: unknown;
    data?: unknown;
    query_string?: unknown;
    url?: string;
  };
  user?: unknown;
  [otherKey: string]: unknown;
}

const HEADERS_THAT_ARE_ALWAYS_REMOVED = ['authorization', 'cookie', 'set-cookie', 'x-paystack-signature'];

export function scrubSensitiveDataFromErrorEvent<EventType extends ScrubbableErrorEvent>(errorEvent: EventType): EventType {
  if (!errorEvent.request) return errorEvent;

  const scrubbedRequest = { ...errorEvent.request };
  delete scrubbedRequest.cookies;
  delete scrubbedRequest.data; // request bodies contain passwords, card references and answers
  delete scrubbedRequest.query_string; // may contain reset tokens

  if (scrubbedRequest.headers) {
    scrubbedRequest.headers = Object.fromEntries(
      Object.entries(scrubbedRequest.headers).filter(([headerName]) => !HEADERS_THAT_ARE_ALWAYS_REMOVED.includes(headerName.toLowerCase())),
    );
  }
  if (typeof scrubbedRequest.url === 'string') scrubbedRequest.url = scrubbedRequest.url.split('?')[0];

  return { ...errorEvent, request: scrubbedRequest, user: undefined };
}
