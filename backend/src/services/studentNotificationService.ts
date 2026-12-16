import { environmentConfiguration } from '../configuration/environmentConfiguration';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { createInAppNotification } from './inAppNotificationService';
import { sendEmail } from './emailDeliveryService';
import { buildPaymentSuccessEmail, buildRegistrationWelcomeEmail, buildScholarshipDecisionEmail } from './emailTemplates';

/**
 * Both functions are "fire and forget": call them WITHOUT await so the student never waits for the mail server.
 * They catch everything themselves, so they can never crash the request that triggered them.
 */
export async function notifyStudentOfSuccessfulRegistration(registeredStudent: { fullName: string; emailAddress: string }): Promise<void> {
  try {
    await sendEmail(
      buildRegistrationWelcomeEmail({
        recipientEmailAddress: registeredStudent.emailAddress,
        studentFullName: registeredStudent.fullName,
        signInPageUrl: `${environmentConfiguration.frontendBaseUrl}/login`,
        coursesPageUrl: `${environmentConfiguration.frontendBaseUrl}/courses`,
      }),
    );
  } catch (notificationError) {
    console.error('Could not prepare the registration e-mail:', notificationError);
  }
}

export async function notifyStudentOfSuccessfulPayment(paystackReference: string): Promise<void> {
  try {
    const completedPayment = await prismaDatabaseClient.payment.findUnique({ where: { paystackReference } });
    if (!completedPayment || completedPayment.paymentStatus !== 'SUCCESSFUL') return;

    const [paidStudent, purchasedCourse, grantedEnrollment] = await Promise.all([
      prismaDatabaseClient.user.findUnique({ where: { id: completedPayment.studentUserId } }),
      prismaDatabaseClient.course.findUnique({ where: { id: completedPayment.courseId } }),
      prismaDatabaseClient.enrollment.findUnique({
        where: { studentUserId_courseId: { studentUserId: completedPayment.studentUserId, courseId: completedPayment.courseId } },
      }),
    ]);
    if (!paidStudent || !purchasedCourse) return;

    // In-app (live) notifications first, so they appear even when e-mail is switched off.
    void createInAppNotification({
      recipientUserId: paidStudent.id,
      notificationType: 'PAYMENT',
      title: 'Payment confirmed',
      message: `You now have access to "${purchasedCourse.title}". Happy learning!`,
      linkPath: '/my-learning',
    });
    void createInAppNotification({
      recipientUserId: purchasedCourse.instructorUserId,
      notificationType: 'ENROLLMENT',
      title: 'New student enrolled',
      message: `${paidStudent.fullName} enrolled in "${purchasedCourse.title}".`,
      linkPath: '/instructor/analytics',
    });

    await sendEmail(
      buildPaymentSuccessEmail({
        recipientEmailAddress: paidStudent.emailAddress,
        studentFullName: paidStudent.fullName,
        courseTitle: purchasedCourse.title,
        amountPaidInKobo: completedPayment.amountInKobo,
        paymentReference: completedPayment.paystackReference,
        paymentCompletedAt: completedPayment.paidAt ?? new Date(),
        accessExpiresAt: grantedEnrollment?.accessExpiresAt ?? null,
        gracePeriodEndsAt: grantedEnrollment?.gracePeriodEndsAt ?? null,
        isScholarshipPayment: completedPayment.isScholarshipPayment,
        myLearningPageUrl: `${environmentConfiguration.frontendBaseUrl}/my-learning`,
      }),
    );
  } catch (notificationError) {
    console.error('Could not prepare the payment e-mail:', notificationError);
  }
}

/** Fire and forget (call without await): tells the student by e-mail that their scholarship was approved or rejected. */
export async function notifyStudentOfScholarshipDecisionByEmail(details: {
  applicantUserId: string;
  courseTitle: string;
  wasApproved: boolean;
  reviewerNote: string | null;
}): Promise<void> {
  try {
    const applicant = await prismaDatabaseClient.user.findUnique({ where: { id: details.applicantUserId } });
    if (!applicant) return;
    await sendEmail(
      buildScholarshipDecisionEmail({
        recipientEmailAddress: applicant.emailAddress,
        studentFullName: applicant.fullName,
        courseTitle: details.courseTitle,
        wasApproved: details.wasApproved,
        reviewerNote: details.reviewerNote,
        registrationFeeInKobo: environmentConfiguration.scholarshipRegistrationFeeInKobo,
        scholarshipPageUrl: `${environmentConfiguration.frontendBaseUrl}/scholarship`,
      }),
    );
  } catch (notificationError) {
    console.error('Could not prepare the scholarship decision e-mail:', notificationError);
  }
}
