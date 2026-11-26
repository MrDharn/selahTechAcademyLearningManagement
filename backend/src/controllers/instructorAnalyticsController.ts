import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { buildLessonFunnel, buildMonthlyAmountTrend, buildMonthlyTrend, calculatePercentage, summarizeQuizAttempts } from '../rules/courseAnalyticsRules';
import { summarizeRatings } from '../rules/courseRatingRules';
import { assertUserCanManageCourse } from '../services/courseOwnershipService';
import { asyncRequestHandler } from '../utilities/asyncRequestHandler';

/** One row per course the signed-in instructor manages (admins see every course), plus grand totals. */
export const getAnalyticsOverview = asyncRequestHandler(async (request, response) => {
  const authenticatedUser = request.authenticatedUser!;
  const managedCourses = await prismaDatabaseClient.course.findMany({
    where: authenticatedUser.userRole === 'ADMIN' ? {} : { instructorUserId: authenticatedUser.userId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, isPublished: true, category: true },
  });
  const managedCourseIds = managedCourses.map((course) => course.id);

  const [enrollmentCounts, certificateCounts, revenueTotals, ratingRows] = await Promise.all([
    prismaDatabaseClient.enrollment.groupBy({ by: ['courseId'], where: { courseId: { in: managedCourseIds } }, _count: { _all: true } }),
    prismaDatabaseClient.certificate.groupBy({ by: ['courseId'], where: { courseId: { in: managedCourseIds } }, _count: { _all: true } }),
    prismaDatabaseClient.payment.groupBy({ by: ['courseId'], where: { courseId: { in: managedCourseIds }, paymentStatus: 'SUCCESSFUL' }, _sum: { amountInKobo: true } }),
    prismaDatabaseClient.courseReview.groupBy({ by: ['courseId'], where: { courseId: { in: managedCourseIds } }, _avg: { ratingOutOfFive: true }, _count: { _all: true } }),
  ]);

  const courseRows = managedCourses.map((course) => {
    const enrolledStudentCount = enrollmentCounts.find((row) => row.courseId === course.id)?._count._all ?? 0;
    const completedStudentCount = certificateCounts.find((row) => row.courseId === course.id)?._count._all ?? 0;
    const ratingRow = ratingRows.find((row) => row.courseId === course.id);
    return {
      courseId: course.id,
      title: course.title,
      isPublished: course.isPublished,
      category: course.category,
      enrolledStudentCount,
      completedStudentCount,
      completionPercentage: calculatePercentage(completedStudentCount, enrolledStudentCount),
      revenueInKobo: revenueTotals.find((row) => row.courseId === course.id)?._sum.amountInKobo ?? 0,
      averageRating: ratingRow?._avg.ratingOutOfFive ? Math.round(ratingRow._avg.ratingOutOfFive * 10) / 10 : null,
      reviewCount: ratingRow?._count._all ?? 0,
    };
  });

  const totalEnrolled = courseRows.reduce((runningTotal, row) => runningTotal + row.enrolledStudentCount, 0);
  const totalCompleted = courseRows.reduce((runningTotal, row) => runningTotal + row.completedStudentCount, 0);

  const unansweredQuestionCount = await prismaDatabaseClient.lessonQuestion.count({
    where: { answers: { none: {} }, lesson: { courseModule: { courseId: { in: managedCourseIds } } } },
  });

  response.json({
    totals: {
      courseCount: courseRows.length,
      enrolledStudentCount: totalEnrolled,
      completedStudentCount: totalCompleted,
      completionPercentage: calculatePercentage(totalCompleted, totalEnrolled),
      revenueInKobo: courseRows.reduce((runningTotal, row) => runningTotal + row.revenueInKobo, 0),
      unansweredQuestionCount,
    },
    courses: courseRows,
  });
});

/** Everything about one course: headline numbers, enrollment trend, where students drop off, and quiz results. */
export const getCourseAnalytics = asyncRequestHandler(async (request, response) => {
  const course = await assertUserCanManageCourse(request.authenticatedUser!, request.params.courseId);
  const now = new Date();

  const [courseStructure, enrollments, certificateCount, successfulPayments, reviews, completedProgressByLesson, quizAttempts, unansweredQuestionCount] = await Promise.all([
    prismaDatabaseClient.courseModule.findMany({
      where: { courseId: course.id },
      orderBy: { sequenceOrderNumber: 'asc' },
      include: { lessons: { orderBy: { sequenceOrderNumber: 'asc' }, include: { assessment: { select: { id: true, title: true } } } } },
    }),
    prismaDatabaseClient.enrollment.findMany({ where: { courseId: course.id }, select: { enrollmentType: true, enrolledAt: true, accessExpiresAt: true, gracePeriodEndsAt: true } }),
    prismaDatabaseClient.certificate.count({ where: { courseId: course.id } }),
    prismaDatabaseClient.payment.findMany({ where: { courseId: course.id, paymentStatus: 'SUCCESSFUL' }, select: { amountInKobo: true, paymentKind: true, paidAt: true, createdAt: true } }),
    prismaDatabaseClient.courseReview.findMany({ where: { courseId: course.id }, select: { ratingOutOfFive: true } }),
    prismaDatabaseClient.lessonProgress.groupBy({
      by: ['lessonId'],
      where: { isCompleted: true, lesson: { courseModule: { courseId: course.id } } },
      _count: { _all: true },
    }),
    prismaDatabaseClient.assessmentAttempt.findMany({
      where: { assessment: { lesson: { courseModule: { courseId: course.id } } } },
      select: { assessmentId: true, studentUserId: true, hasPassed: true },
    }),
    prismaDatabaseClient.lessonQuestion.count({ where: { answers: { none: {} }, lesson: { courseModule: { courseId: course.id } } } }),
  ]);

  const scholarshipStudentCount = enrollments.filter((enrollment) => enrollment.enrollmentType === 'SCHOLARSHIP').length;
  const standardStudentCount = enrollments.length - scholarshipStudentCount;

  let positionInCourse = 0;
  const lessonCounts = courseStructure.flatMap((courseModule) =>
    courseModule.lessons.map((lesson) => {
      positionInCourse += 1;
      return {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        positionInCourse,
        eligibleStudentCount: standardStudentCount + (courseModule.isIncludedInScholarship ? scholarshipStudentCount : 0),
        completedStudentCount: completedProgressByLesson.find((row) => row.lessonId === lesson.id)?._count._all ?? 0,
      };
    }),
  );

  const assessmentIdByLessonId = new Map(courseStructure.flatMap((courseModule) => courseModule.lessons.map((lesson) => [lesson.id, lesson.assessment?.id] as const)));
  const funnel = buildLessonFunnel(lessonCounts).map((row) => {
    const assessmentId = assessmentIdByLessonId.get(row.lessonId);
    return { ...row, quiz: assessmentId ? summarizeQuizAttempts(quizAttempts.filter((attempt) => attempt.assessmentId === assessmentId)) : null };
  });

  const nowTimestamp = now.getTime();
  const activeStudentCount = enrollments.filter((enrollment) => enrollment.accessExpiresAt.getTime() > nowTimestamp).length;
  const gracePeriodStudentCount = enrollments.filter((enrollment) => enrollment.accessExpiresAt.getTime() <= nowTimestamp && enrollment.gracePeriodEndsAt.getTime() > nowTimestamp).length;

  response.json({
    course: { courseId: course.id, title: course.title, isPublished: course.isPublished },
    headline: {
      enrolledStudentCount: enrollments.length,
      scholarshipStudentCount,
      activeStudentCount,
      gracePeriodStudentCount,
      expiredStudentCount: enrollments.length - activeStudentCount - gracePeriodStudentCount,
      completedStudentCount: certificateCount,
      completionPercentage: calculatePercentage(certificateCount, enrollments.length),
      revenueInKobo: successfulPayments.reduce((runningTotal, payment) => runningTotal + payment.amountInKobo, 0),
      renewalCount: successfulPayments.filter((payment) => payment.paymentKind === 'RENEWAL').length,
      retakeCount: successfulPayments.filter((payment) => payment.paymentKind === 'RETAKE').length,
      unansweredQuestionCount,
      ...summarizeRatings(reviews.map((review) => review.ratingOutOfFive)),
    },
    enrollmentTrend: buildMonthlyTrend(enrollments.map((enrollment) => enrollment.enrolledAt), now),
    revenueTrend: buildMonthlyAmountTrend(
      successfulPayments.map((payment) => ({ date: payment.paidAt ?? payment.createdAt, amountInKobo: payment.amountInKobo })),
      now,
    ),
    lessonFunnel: funnel,
  });
});
