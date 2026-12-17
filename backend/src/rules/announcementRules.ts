import { z } from 'zod';

export const ANNOUNCEMENT_AUDIENCES = ['ALL_USERS', 'ALL_STUDENTS', 'ALL_INSTRUCTORS', 'SCHOLARSHIP_FELLOWS', 'COURSE_STUDENTS'] as const;
export type AnnouncementAudience = (typeof ANNOUNCEMENT_AUDIENCES)[number];

/** Brevo's free plan allows 300 e-mails a day, so one announcement may e-mail at most this many people. */
export const MAXIMUM_ANNOUNCEMENT_EMAIL_RECIPIENTS = 250;

/** A link inside the app must start with a single "/", so an announcement can never send people to another website. */
export function isSafeInternalLinkPath(linkPath: string): boolean {
  return linkPath.startsWith('/') && !linkPath.startsWith('//') && !linkPath.includes('://') && !linkPath.includes('\\');
}

export const announcementRequestSchema = z
  .object({
    audience: z.enum(ANNOUNCEMENT_AUDIENCES),
    courseId: z.string().uuid().optional(),
    title: z.string().trim().min(3).max(100),
    message: z.string().trim().min(3).max(2000),
    linkPath: z.string().trim().max(200).optional(),
    alsoSendEmail: z.boolean().default(false),
  })
  .superRefine((request, context) => {
    if (request.audience === 'COURSE_STUDENTS' && !request.courseId) {
      context.addIssue({ code: 'custom', path: ['courseId'], message: 'Choose a course for this audience.' });
    }
    if (request.linkPath && !isSafeInternalLinkPath(request.linkPath)) {
      context.addIssue({ code: 'custom', path: ['linkPath'], message: 'The link must be a page inside the app, such as /courses.' });
    }
  });

export type AnnouncementRequest = z.infer<typeof announcementRequestSchema>;
