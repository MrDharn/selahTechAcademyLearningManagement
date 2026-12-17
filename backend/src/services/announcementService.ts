import { environmentConfiguration } from '../configuration/environmentConfiguration';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import type { AnnouncementAudience } from '../rules/announcementRules';
import { sendEmail } from './emailDeliveryService';
import { buildAnnouncementEmail } from './emailTemplates';
import { createInAppNotification } from './inAppNotificationService';

export interface AnnouncementRecipient {
  id: string;
  fullName: string;
  emailAddress: string;
}

const recipientFields = { id: true, fullName: true, emailAddress: true } as const;

/** Everyone who should receive the announcement (active accounts only, no duplicates). */
export async function resolveAnnouncementRecipients(audience: AnnouncementAudience, courseId?: string): Promise<AnnouncementRecipient[]> {
  let recipients: AnnouncementRecipient[] = [];

  if (audience === 'ALL_USERS') {
    recipients = await prismaDatabaseClient.user.findMany({ where: { isAccountActive: true }, select: recipientFields });
  } else if (audience === 'ALL_STUDENTS' || audience === 'ALL_INSTRUCTORS') {
    recipients = await prismaDatabaseClient.user.findMany({
      where: { isAccountActive: true, userRole: audience === 'ALL_STUDENTS' ? 'STUDENT' : 'INSTRUCTOR' },
      select: recipientFields,
    });
  } else if (audience === 'SCHOLARSHIP_FELLOWS') {
    const approvedApplications = await prismaDatabaseClient.scholarshipApplication.findMany({
      where: { applicationStatus: 'APPROVED', ...(courseId ? { courseId } : {}), applicantUser: { isAccountActive: true } },
      select: { applicantUser: { select: recipientFields } },
    });
    recipients = approvedApplications.map((application) => application.applicantUser);
  } else if (audience === 'COURSE_STUDENTS' && courseId) {
    const courseEnrollments = await prismaDatabaseClient.enrollment.findMany({
      where: { courseId, studentUser: { isAccountActive: true } },
      select: { studentUser: { select: recipientFields } },
    });
    recipients = courseEnrollments.map((enrollment) => enrollment.studentUser);
  }

  const uniqueRecipientsById = new Map(recipients.map((recipient) => [recipient.id, recipient]));
  return [...uniqueRecipientsById.values()];
}

/** Runs after the admin already got their answer (call without await). Never throws. */
export async function deliverAnnouncement(details: {
  recipients: AnnouncementRecipient[];
  title: string;
  message: string;
  linkPath?: string;
  alsoSendEmail: boolean;
}): Promise<void> {
  try {
    const BATCH_SIZE = 20;
    for (let startIndex = 0; startIndex < details.recipients.length; startIndex += BATCH_SIZE) {
      const batch = details.recipients.slice(startIndex, startIndex + BATCH_SIZE);
      await Promise.all(
        batch.map((recipient) =>
          createInAppNotification({
            recipientUserId: recipient.id,
            notificationType: 'ANNOUNCEMENT',
            title: details.title,
            message: details.message,
            linkPath: details.linkPath,
          }),
        ),
      );
    }

    if (details.alsoSendEmail) {
      const buttonPath = details.linkPath ?? '/';
      for (const recipient of details.recipients) {
        await sendEmail(
          buildAnnouncementEmail({
            recipientEmailAddress: recipient.emailAddress,
            recipientFullName: recipient.fullName,
            title: details.title,
            message: details.message,
            buttonUrl: `${environmentConfiguration.frontendBaseUrl}${buttonPath}`,
          }),
        );
      }
    }
  } catch (deliveryError) {
    console.error('[announcement delivery failed]', deliveryError);
  }
}
