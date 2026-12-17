import { z } from 'zod';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import {
  ANNOUNCEMENT_AUDIENCES,
  MAXIMUM_ANNOUNCEMENT_EMAIL_RECIPIENTS,
  announcementRequestSchema,
} from '../rules/announcementRules';
import { deliverAnnouncement, resolveAnnouncementRecipients } from '../services/announcementService';
import { ApplicationError } from '../utilities/ApplicationError';
import { asyncRequestHandler } from '../utilities/asyncRequestHandler';

const audiencePreviewQuerySchema = z.object({
  audience: z.enum(ANNOUNCEMENT_AUDIENCES),
  courseId: z.string().uuid().optional(),
});

/** How many people an announcement would reach, so the admin can check before sending. */
export const previewAnnouncementAudience = asyncRequestHandler(async (request, response) => {
  const { audience, courseId } = audiencePreviewQuerySchema.parse(request.query);
  const recipients = await resolveAnnouncementRecipients(audience, courseId);
  response.json({ recipientCount: recipients.length, maximumEmailRecipients: MAXIMUM_ANNOUNCEMENT_EMAIL_RECIPIENTS });
});

export const listCoursesForAnnouncements = asyncRequestHandler(async (_request, response) => {
  const courses = await prismaDatabaseClient.course.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } });
  response.json({ courses });
});

export const sendAnnouncement = asyncRequestHandler(async (request, response) => {
  const announcement = announcementRequestSchema.parse(request.body);
  const recipients = await resolveAnnouncementRecipients(announcement.audience, announcement.courseId);

  if (recipients.length === 0) {
    throw new ApplicationError(400, 'No one is in this audience yet.', 'ANNOUNCEMENT_AUDIENCE_EMPTY');
  }
  if (announcement.alsoSendEmail && recipients.length > MAXIMUM_ANNOUNCEMENT_EMAIL_RECIPIENTS) {
    throw new ApplicationError(
      400,
      `This audience has ${recipients.length} people. E-mail is limited to ${MAXIMUM_ANNOUNCEMENT_EMAIL_RECIPIENTS} per announcement. Turn off e-mail or choose a smaller audience.`,
      'ANNOUNCEMENT_TOO_MANY_EMAIL_RECIPIENTS',
    );
  }

  // Delivery continues in the background so the admin does not wait for hundreds of e-mails.
  void deliverAnnouncement({
    recipients,
    title: announcement.title,
    message: announcement.message,
    linkPath: announcement.linkPath || undefined,
    alsoSendEmail: announcement.alsoSendEmail,
  });

  response.status(202).json({ recipientCount: recipients.length, emailQueued: announcement.alsoSendEmail });
});
