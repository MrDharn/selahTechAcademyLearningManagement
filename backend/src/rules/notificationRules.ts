/** Formats one server-sent event: "event: name" and "data: json" lines, ended by a blank line. */
export function formatServerSentEvent(eventName: string, eventData: unknown): string {
  return `event: ${eventName}\ndata: ${JSON.stringify(eventData)}\n\n`;
}

/** Keeps notification text short: cuts at the limit and adds an ellipsis, collapsing line breaks. */
export function shortenNotificationText(fullText: string, maximumLength: number): string {
  const singleLineText = fullText.replace(/\s+/g, ' ').trim();
  if (singleLineText.length <= maximumLength) return singleLineText;
  return `${singleLineText.slice(0, Math.max(0, maximumLength - 1)).trimEnd()}\u2026`;
}
