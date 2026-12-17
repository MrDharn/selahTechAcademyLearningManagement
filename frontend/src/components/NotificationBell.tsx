import { useEffect, useRef, useState } from 'react';
import { useAuthentication } from '../context/AuthenticationContext';
import { useNotifications } from '../context/NotificationContext';
import type { AppNotification } from '../types/applicationTypes';
import { formatTimeAgo } from '../utilities/formattingUtilities';

const NOTIFICATION_ICONS: Record<AppNotification['notificationType'], string> = {
  SCHOLARSHIP: '🎓',
  PAYMENT: '💳',
  ENROLLMENT: '🧑‍🎓',
  QUESTION: '❓',
  ANSWER: '💬',
  REVIEW: '⭐',
  COURSE_STATUS: '📚',
  ANNOUNCEMENT: '📢',
};

/** The bell in the navigation bar: a counter of unread notifications and a list that updates live. */
export function NotificationBell({ placement }: { placement: 'bar' | 'menu' }) {
  const { currentUser } = useAuthentication();
  const { notifications, unreadNotificationCount, isLiveConnectionActive, openNotification, markAllNotificationsAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const bellContainerReference = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeWhenClickingElsewhere = (pointerEvent: PointerEvent) => {
      if (!bellContainerReference.current?.contains(pointerEvent.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeWhenClickingElsewhere);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeWhenClickingElsewhere);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  if (!currentUser) return null;

  const unreadBadgeText = unreadNotificationCount > 99 ? '99+' : String(unreadNotificationCount);

  return (
    <div className={`notification-bell notification-bell--${placement}${isOpen ? ' notification-bell--open' : ''}`} ref={bellContainerReference}>
      <button
        type="button"
        className="notification-bell__trigger"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={unreadNotificationCount > 0 ? `Notifications, ${unreadNotificationCount} unread` : 'Notifications'}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unreadNotificationCount > 0 && <span className="notification-bell__badge">{unreadBadgeText}</span>}
      </button>

      {isOpen && (
        <div className="notification-bell__panel" role="dialog" aria-label="Notifications">
          <div className="notification-bell__header">
            <strong>Notifications</strong>
            <span className={`notification-bell__live${isLiveConnectionActive ? ' notification-bell__live--on' : ''}`} title={isLiveConnectionActive ? 'Live updates on' : 'Reconnecting…'}>
              {isLiveConnectionActive ? 'Live' : 'Offline'}
            </span>
            {unreadNotificationCount > 0 && (
              <button type="button" className="notification-bell__mark-all" onClick={markAllNotificationsAsRead}>
                Mark all as read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="notification-bell__empty muted-text">You're all caught up. New activity will appear here instantly.</p>
          ) : (
            <ul className="notification-bell__list">
              {notifications.map((notification) => (
                <li key={notification.notificationId}>
                  <button
                    type="button"
                    className={`notification-bell__item${notification.isRead ? '' : ' notification-bell__item--unread'}`}
                    onClick={() => {
                      setIsOpen(false);
                      openNotification(notification);
                    }}
                  >
                    <span className="notification-bell__icon" aria-hidden="true">
                      {NOTIFICATION_ICONS[notification.notificationType] ?? '🔔'}
                    </span>
                    <span className="notification-bell__text">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small className="muted-text">{formatTimeAgo(notification.createdAt)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
