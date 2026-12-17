import { useEffect, useState, type CSSProperties } from 'react';

interface StatusMessageProps {
  messageKind: 'error' | 'success' | 'info' | 'warning';
  messageText: string | null | undefined;
  /** Keep the message on screen (no countdown, no fade). Default: errors and successes are temporary, info and warnings stay. */
  isPersistent?: boolean;
  durationInMilliseconds?: number;
}

const DEFAULT_TEMPORARY_MESSAGE_DURATION_IN_MILLISECONDS = 8000;

export function StatusMessage({ messageKind, messageText, isPersistent, durationInMilliseconds }: StatusMessageProps) {
  const shouldStayOnScreen = isPersistent ?? (messageKind === 'info' || messageKind === 'warning');
  const visibleDuration = durationInMilliseconds ?? DEFAULT_TEMPORARY_MESSAGE_DURATION_IN_MILLISECONDS;
  const [wasDismissed, setWasDismissed] = useState(false);

  // A new message (or the same text shown again after being cleared) starts a fresh countdown.
  useEffect(() => {
    setWasDismissed(false);
    if (!messageText || shouldStayOnScreen) return;
    const removalTimer = window.setTimeout(() => setWasDismissed(true), visibleDuration);
    return () => window.clearTimeout(removalTimer);
  }, [messageText, shouldStayOnScreen, visibleDuration]);

  // Removing the element (not only fading it) is what gives the page its original height back.
  if (!messageText || wasDismissed) return null;

  return (
    <div
      className={`status-message status-message--${messageKind}${shouldStayOnScreen ? ' status-message--persistent' : ''}`}
      style={{ '--status-message-duration': `${visibleDuration}ms` } as CSSProperties}
      role={messageKind === 'error' ? 'alert' : 'status'}
    >
      <span className="status-message__text">{messageText}</span>
      {!shouldStayOnScreen && (
        <button type="button" className="status-message__close-button" aria-label="Dismiss message" onClick={() => setWasDismissed(true)}>
          ×
        </button>
      )}
    </div>
  );
}
