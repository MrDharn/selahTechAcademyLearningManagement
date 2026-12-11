import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthentication } from './AuthenticationContext';
import { API_BASE_URL, readStoredAuthenticationToken, sendApiRequest } from '../services/applicationProgrammingInterfaceClient';
import type { AppNotification, NotificationListResponse } from '../types/applicationTypes';

/** Other pages can listen for this to refresh their own data the moment something changes: window.addEventListener(NOTIFICATION_ARRIVED_EVENT_NAME, ...). */
export const NOTIFICATION_ARRIVED_EVENT_NAME = 'selahtech:notification-arrived';

const FIRST_RECONNECT_DELAY_MILLISECONDS = 2_000;
const LONGEST_RECONNECT_DELAY_MILLISECONDS = 30_000;
const TOAST_VISIBLE_MILLISECONDS = 6_000;
const MAXIMUM_NOTIFICATIONS_KEPT_IN_MEMORY = 50;

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadNotificationCount: number;
  isLiveConnectionActive: boolean;
  openNotification: (notification: AppNotification) => void;
  markAllNotificationsAsRead: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

/** Pulls the data lines out of one server-sent-event block ("event: x\ndata: {...}"). */
function parseServerSentEventBlock(eventBlock: string): { eventName: string; eventData: string } | null {
  let eventName = 'message';
  const dataLines: string[] = [];
  for (const eventLine of eventBlock.split('\n')) {
    if (eventLine.startsWith('event:')) eventName = eventLine.slice(6).trim();
    else if (eventLine.startsWith('data:')) dataLines.push(eventLine.slice(5).trim());
  }
  return dataLines.length > 0 ? { eventName, eventData: dataLines.join('\n') } : null;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuthentication();
  const navigateToPage = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [isLiveConnectionActive, setIsLiveConnectionActive] = useState(false);
  const [toastNotification, setToastNotification] = useState<AppNotification | null>(null);
  const toastTimerReference = useRef<number | undefined>(undefined);
  const signedInUserId = currentUser?.userId ?? null;

  const loadSavedNotifications = useCallback(async () => {
    const savedNotifications = await sendApiRequest<NotificationListResponse>('/notifications');
    setNotifications(savedNotifications.notifications);
    setUnreadNotificationCount(savedNotifications.unreadNotificationCount);
  }, []);

  const handleLiveNotification = useCallback((liveNotification: AppNotification) => {
    setNotifications((previousNotifications) =>
      [liveNotification, ...previousNotifications.filter((existing) => existing.notificationId !== liveNotification.notificationId)].slice(0, MAXIMUM_NOTIFICATIONS_KEPT_IN_MEMORY),
    );
    setUnreadNotificationCount((previousCount) => previousCount + 1);
    setToastNotification(liveNotification);
    window.clearTimeout(toastTimerReference.current);
    toastTimerReference.current = window.setTimeout(() => setToastNotification(null), TOAST_VISIBLE_MILLISECONDS);
    window.dispatchEvent(new CustomEvent(NOTIFICATION_ARRIVED_EVENT_NAME, { detail: liveNotification }));
  }, []);

  // One live connection per signed-in person. fetch() is used instead of EventSource because EventSource cannot send the Authorization header.
  useEffect(() => {
    if (!signedInUserId) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      setIsLiveConnectionActive(false);
      return;
    }

    const connectionAbortController = new AbortController();
    let reconnectDelayMilliseconds = FIRST_RECONNECT_DELAY_MILLISECONDS;
    let reconnectTimerId: number | undefined;

    const keepListening = async () => {
      try {
        await loadSavedNotifications().catch(() => undefined);
        const storedAuthenticationToken = readStoredAuthenticationToken();
        if (!storedAuthenticationToken) return;

        const streamResponse = await fetch(`${API_BASE_URL}/notifications/stream`, {
          headers: { Authorization: `Bearer ${storedAuthenticationToken}`, Accept: 'text/event-stream' },
          signal: connectionAbortController.signal,
        });
        // 401 means the session ended: stop quietly instead of retrying forever.
        if (streamResponse.status === 401 || streamResponse.status === 403) return;
        if (!streamResponse.ok || !streamResponse.body) throw new Error(`Live connection answered ${streamResponse.status}`);

        setIsLiveConnectionActive(true);
        reconnectDelayMilliseconds = FIRST_RECONNECT_DELAY_MILLISECONDS;
        const streamReader = streamResponse.body.getReader();
        const textDecoder = new TextDecoder();
        let unprocessedText = '';

        for (;;) {
          const { done, value } = await streamReader.read();
          if (done) break;
          unprocessedText += textDecoder.decode(value, { stream: true });
          const eventBlocks = unprocessedText.split('\n\n');
          unprocessedText = eventBlocks.pop() ?? '';
          for (const eventBlock of eventBlocks) {
            const parsedEvent = parseServerSentEventBlock(eventBlock);
            if (parsedEvent?.eventName === 'notification') handleLiveNotification(JSON.parse(parsedEvent.eventData) as AppNotification);
          }
        }
        throw new Error('Live connection closed');
      } catch {
        if (connectionAbortController.signal.aborted) return;
        setIsLiveConnectionActive(false);
        // Try again with a growing pause, so a sleeping or restarting server is not hammered.
        reconnectTimerId = window.setTimeout(keepListening, reconnectDelayMilliseconds);
        reconnectDelayMilliseconds = Math.min(reconnectDelayMilliseconds * 2, LONGEST_RECONNECT_DELAY_MILLISECONDS);
      }
    };

    void keepListening();
    return () => {
      connectionAbortController.abort();
      window.clearTimeout(reconnectTimerId);
      setIsLiveConnectionActive(false);
    };
  }, [signedInUserId, loadSavedNotifications, handleLiveNotification]);

  useEffect(() => () => window.clearTimeout(toastTimerReference.current), []);

  const openNotification = useCallback(
    (notification: AppNotification) => {
      setToastNotification(null);
      if (!notification.isRead) {
        setNotifications((previous) => previous.map((existing) => (existing.notificationId === notification.notificationId ? { ...existing, isRead: true } : existing)));
        setUnreadNotificationCount((previousCount) => Math.max(0, previousCount - 1));
        void sendApiRequest(`/notifications/${notification.notificationId}/read`, { httpMethod: 'POST' }).catch(() => undefined);
      }
      if (notification.linkPath) navigateToPage(notification.linkPath);
    },
    [navigateToPage],
  );

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications((previous) => previous.map((existing) => ({ ...existing, isRead: true })));
    setUnreadNotificationCount(0);
    void sendApiRequest('/notifications/read-all', { httpMethod: 'POST' }).catch(() => undefined);
  }, []);

  const contextValue = useMemo(
    () => ({ notifications, unreadNotificationCount, isLiveConnectionActive, openNotification, markAllNotificationsAsRead }),
    [notifications, unreadNotificationCount, isLiveConnectionActive, openNotification, markAllNotificationsAsRead],
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      {toastNotification && (
        <button type="button" className="notification-toast" onClick={() => openNotification(toastNotification)} aria-live="polite">
          <strong>{toastNotification.title}</strong>
          <span>{toastNotification.message}</span>
        </button>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const notificationContextValue = useContext(NotificationContext);
  if (!notificationContextValue) throw new Error('useNotifications must be used inside NotificationProvider');
  return notificationContextValue;
}
