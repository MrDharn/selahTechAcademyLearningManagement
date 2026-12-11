import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { formatServerSentEvent } from '../rules/notificationRules';
import { toPublicNotification } from '../services/inAppNotificationService';
import { registerLiveConnection, unregisterLiveConnection } from '../services/notificationStreamHub';
import { asyncRequestHandler } from '../utilities/asyncRequestHandler';

const MAXIMUM_NOTIFICATIONS_IN_LIST = 30;
const LIVE_CONNECTION_HEARTBEAT_MILLISECONDS = 25_000;

export const listMyNotifications = asyncRequestHandler(async (request, response) => {
  const recipientUserId = request.authenticatedUser!.userId;
  const [latestNotifications, unreadNotificationCount] = await Promise.all([
    prismaDatabaseClient.notification.findMany({ where: { recipientUserId }, orderBy: { createdAt: 'desc' }, take: MAXIMUM_NOTIFICATIONS_IN_LIST }),
    prismaDatabaseClient.notification.count({ where: { recipientUserId, isRead: false } }),
  ]);
  response.json({ unreadNotificationCount, notifications: latestNotifications.map(toPublicNotification) });
});

export const markNotificationAsRead = asyncRequestHandler(async (request, response) => {
  await prismaDatabaseClient.notification.updateMany({
    where: { id: request.params.notificationId, recipientUserId: request.authenticatedUser!.userId },
    data: { isRead: true },
  });
  response.status(204).send();
});

export const markAllNotificationsAsRead = asyncRequestHandler(async (request, response) => {
  await prismaDatabaseClient.notification.updateMany({
    where: { recipientUserId: request.authenticatedUser!.userId, isRead: false },
    data: { isRead: true },
  });
  response.status(204).send();
});

/** The live channel: stays open and receives "notification" events the moment something happens. */
export const openLiveNotificationStream = (request: import('express').Request, response: import('express').Response) => {
  const connectedUserId = request.authenticatedUser!.userId;

  response.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // stop proxies from holding the stream back
  });
  response.flushHeaders();
  response.write(formatServerSentEvent('connected', { connectedAt: new Date().toISOString() }));

  registerLiveConnection(connectedUserId, response);

  // Hosting proxies close silent connections after about a minute, so a tiny comment line is sent regularly.
  const heartbeatTimer = setInterval(() => response.write(': keep-alive\n\n'), LIVE_CONNECTION_HEARTBEAT_MILLISECONDS);

  request.on('close', () => {
    clearInterval(heartbeatTimer);
    unregisterLiveConnection(connectedUserId, response);
  });
};
