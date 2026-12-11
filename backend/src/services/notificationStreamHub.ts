import type { Response } from 'express';
import { formatServerSentEvent } from '../rules/notificationRules';

/**
 * Keeps the open "live" connections, per user, in this server's memory.
 * One API instance is enough for a school-sized site. If you ever run several instances,
 * notifications are still SAVED for everyone; only the instant push would reach just the instance the person is connected to.
 */
const openConnectionsByUserId = new Map<string, Set<Response>>();

export function registerLiveConnection(userId: string, connectionResponse: Response) {
  const userConnections = openConnectionsByUserId.get(userId) ?? new Set<Response>();
  userConnections.add(connectionResponse);
  openConnectionsByUserId.set(userId, userConnections);
}

export function unregisterLiveConnection(userId: string, connectionResponse: Response) {
  const userConnections = openConnectionsByUserId.get(userId);
  if (!userConnections) return;
  userConnections.delete(connectionResponse);
  if (userConnections.size === 0) openConnectionsByUserId.delete(userId);
}

/** Pushes an event to every open tab of one user. Silent when that user is offline. */
export function pushEventToUser(userId: string, eventName: string, eventData: unknown) {
  const userConnections = openConnectionsByUserId.get(userId);
  if (!userConnections) return;
  const serializedEvent = formatServerSentEvent(eventName, eventData);
  for (const connectionResponse of userConnections) {
    try {
      connectionResponse.write(serializedEvent);
    } catch {
      userConnections.delete(connectionResponse);
    }
  }
}
