import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { formatReviewerDisplayName } from '../rules/courseRatingRules';
import { createInAppNotification, notifyAllAdministrators } from './inAppNotificationService';

/** Tells a course owner that a student rated their course. Never throws. */
export async function notifyInstructorAboutReview(courseId: string, studentUserId: string, ratingOutOfFive: number): Promise<void> {
  try {
    const [course, student] = await Promise.all([
      prismaDatabaseClient.course.findUnique({ where: { id: courseId }, select: { title: true, instructorUserId: true } }),
      prismaDatabaseClient.user.findUnique({ where: { id: studentUserId }, select: { fullName: true } }),
    ]);
    if (!course || !student) return;
    await createInAppNotification({
      recipientUserId: course.instructorUserId,
      notificationType: 'REVIEW',
      title: `New ${ratingOutOfFive}-star review`,
      message: `${formatReviewerDisplayName(student.fullName)} reviewed "${course.title}".`,
      linkPath: `/instructor/courses/${courseId}`,
    });
  } catch (notificationError) {
    console.error('[review notification failed]', notificationError);
  }
}

/**
 * When a course is published or unpublished, the "other side" hears about it:
 * administrators when the owner changed it, the owner when an administrator did.
 */
export async function notifyAboutCourseStatusChange(courseDetails: {
  courseId: string;
  courseTitle: string;
  ownerInstructorUserId: string;
  isNowPublished: boolean;
  changedByUserId: string;
}): Promise<void> {
  try {
    const statusWord = courseDetails.isNowPublished ? 'published' : 'unpublished';
    if (courseDetails.changedByUserId === courseDetails.ownerInstructorUserId) {
      await notifyAllAdministrators({
        notificationType: 'COURSE_STATUS',
        title: `Course ${statusWord}`,
        message: `"${courseDetails.courseTitle}" was ${statusWord} by its instructor.`,
        linkPath: '/admin',
      });
    } else {
      await createInAppNotification({
        recipientUserId: courseDetails.ownerInstructorUserId,
        notificationType: 'COURSE_STATUS',
        title: `Your course was ${statusWord}`,
        message: `An administrator ${statusWord} "${courseDetails.courseTitle}".`,
        linkPath: `/instructor/courses/${courseDetails.courseId}`,
      });
    }
  } catch (notificationError) {
    console.error('[course status notification failed]', notificationError);
  }
}
