import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { shortenNotificationText } from '../rules/notificationRules';
import { pushEventToUser } from './notificationStreamHub';

export interface InAppNotificationInput {
  recipientUserId: string;
  notificationType: 'SCHOLARSHIP' | 'PAYMENT' | 'ENROLLMENT' | 'QUESTION' | 'ANSWER' | 'REVIEW' | 'COURSE_STATUS' | 'ANNOUNCEMENT';
  title: string;
  message: string;
  linkPath?: string;
}

export function toPublicNotification(savedNotification: {
  id: string;
  notificationType: string;
  title: string;
  message: string;
  linkPath: string | null;
  isRead: boolean;
  createdAt: Date;
}) {
  return {
    notificationId: savedNotification.id,
    notificationType: savedNotification.notificationType,
    title: savedNotification.title,
    message: savedNotification.message,
    linkPath: savedNotification.linkPath,
    isRead: savedNotification.isRead,
    createdAt: savedNotification.createdAt,
  };
}

/**
 * Saves a notification and pushes it live to the recipient if they are online.
 * It NEVER throws and callers do not need to await it: a notification problem must not break a payment or a question.
 */
export async function createInAppNotification(notificationInput: InAppNotificationInput): Promise<void> {
  try {
    const savedNotification = await prismaDatabaseClient.notification.create({
      data: {
        recipientUserId: notificationInput.recipientUserId,
        notificationType: notificationInput.notificationType,
        title: shortenNotificationText(notificationInput.title, 100),
        message: shortenNotificationText(notificationInput.message, 240),
        linkPath: notificationInput.linkPath ?? null,
      },
    });
    pushEventToUser(notificationInput.recipientUserId, 'notification', toPublicNotification(savedNotification));
  } catch (notificationError) {
    console.error('[in-app notification failed]', notificationError);
  }
}

/** Same notification for every active administrator. */
export async function notifyAllAdministrators(notificationDetails: Omit<InAppNotificationInput, 'recipientUserId'>): Promise<void> {
  try {
    const administrators = await prismaDatabaseClient.user.findMany({ where: { userRole: 'ADMIN', isAccountActive: true }, select: { id: true } });
    await Promise.all(administrators.map((administrator) => createInAppNotification({ ...notificationDetails, recipientUserId: administrator.id })));
  } catch (notificationError) {
    console.error('[admin notification failed]', notificationError);
  }
}
