/** Pure calculations for the instructor analytics pages (no database), so they can be tested alone. */

/** Fewer students than this is too little data to call a lesson "the" drop-off point. */
export const MINIMUM_STUDENTS_FOR_DROP_OFF_INSIGHT = 3;

export function calculatePercentage(partCount: number, wholeCount: number): number {
  if (wholeCount <= 0) return 0;
  return Math.round((partCount / wholeCount) * 100);
}

export interface LessonCompletionCounts {
  lessonId: string;
  lessonTitle: string;
  positionInCourse: number;
  /** Students who are allowed to open this lesson (scholarship students only count for scholarship modules). */
  eligibleStudentCount: number;
  completedStudentCount: number;
}

export interface LessonFunnelRow extends LessonCompletionCounts {
  completionPercentageOfEligible: number;
  /** Students who got to this lesson (finished the one before it) ... */
  reachedStudentCount: number;
  /** ... but did not finish it. */
  lostStudentCount: number;
  dropOffPercentage: number;
  isBiggestDropOff: boolean;
}

/**
 * Lessons are sequential, so "reached" = completed the previous lesson (everyone eligible reaches the first one).
 * The biggest drop-off is the lesson with the highest loss percentage among lessons that enough students reached.
 */
export function buildLessonFunnel(lessonsInOrder: LessonCompletionCounts[]): LessonFunnelRow[] {
  const rows = lessonsInOrder.map((lesson, lessonIndex) => {
    const previousLesson = lessonsInOrder[lessonIndex - 1];
    const reachedStudentCount = previousLesson ? Math.min(lesson.eligibleStudentCount, previousLesson.completedStudentCount) : lesson.eligibleStudentCount;
    const lostStudentCount = Math.max(0, reachedStudentCount - lesson.completedStudentCount);
    return {
      ...lesson,
      completionPercentageOfEligible: calculatePercentage(lesson.completedStudentCount, lesson.eligibleStudentCount),
      reachedStudentCount,
      lostStudentCount,
      dropOffPercentage: calculatePercentage(lostStudentCount, reachedStudentCount),
      isBiggestDropOff: false,
    };
  });

  let worstRow: LessonFunnelRow | null = null;
  for (const row of rows) {
    if (row.reachedStudentCount < MINIMUM_STUDENTS_FOR_DROP_OFF_INSIGHT || row.lostStudentCount === 0) continue;
    if (!worstRow || row.dropOffPercentage > worstRow.dropOffPercentage) worstRow = row;
  }
  if (worstRow) worstRow.isBiggestDropOff = true;
  return rows;
}

export interface MonthlyCount {
  monthKey: string; // "2026-11"
  monthLabel: string; // "Nov 2026"
  count: number;
}

const LAGOS_UTC_OFFSET_IN_MILLISECONDS = 60 * 60 * 1000;
const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toLagosMonthParts(date: Date): { year: number; monthIndex: number } {
  const shifted = new Date(date.getTime() + LAGOS_UTC_OFFSET_IN_MILLISECONDS);
  return { year: shifted.getUTCFullYear(), monthIndex: shifted.getUTCMonth() };
}

/** Counts events per calendar month (Lagos time) for the last N months, oldest first, including months with zero. */
export function buildMonthlyTrend(eventDates: Date[], now: Date, numberOfMonths = 6): MonthlyCount[] {
  const { year: currentYear, monthIndex: currentMonthIndex } = toLagosMonthParts(now);
  const months: MonthlyCount[] = [];

  for (let monthsAgo = numberOfMonths - 1; monthsAgo >= 0; monthsAgo -= 1) {
    const monthSequenceNumber = currentYear * 12 + currentMonthIndex - monthsAgo;
    const year = Math.floor(monthSequenceNumber / 12);
    const monthIndex = monthSequenceNumber % 12;
    months.push({ monthKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}`, monthLabel: `${SHORT_MONTH_NAMES[monthIndex]} ${year}`, count: 0 });
  }

  for (const eventDate of eventDates) {
    const { year, monthIndex } = toLagosMonthParts(eventDate);
    const matchingMonth = months.find((month) => month.monthKey === `${year}-${String(monthIndex + 1).padStart(2, '0')}`);
    if (matchingMonth) matchingMonth.count += 1;
  }
  return months;
}

export interface MonthlyAmount {
  monthKey: string;
  monthLabel: string;
  amountInKobo: number;
}

/** Same month buckets as buildMonthlyTrend, but adds up an amount instead of counting. */
export function buildMonthlyAmountTrend(events: { date: Date; amountInKobo: number }[], now: Date, numberOfMonths = 6): MonthlyAmount[] {
  const monthBuckets = buildMonthlyTrend([], now, numberOfMonths).map((month) => ({ monthKey: month.monthKey, monthLabel: month.monthLabel, amountInKobo: 0 }));
  for (const event of events) {
    const { year, monthIndex } = toLagosMonthParts(event.date);
    const matchingMonth = monthBuckets.find((month) => month.monthKey === `${year}-${String(monthIndex + 1).padStart(2, '0')}`);
    if (matchingMonth) matchingMonth.amountInKobo += event.amountInKobo;
  }
  return monthBuckets;
}

export interface QuizAttemptRecord {
  studentUserId: string;
  hasPassed: boolean;
}

export interface QuizStatistics {
  attemptCount: number;
  studentCount: number;
  /** Students who passed at least once, as a share of the students who tried. */
  studentPassPercentage: number;
  averageAttemptsPerStudent: number;
}

export function summarizeQuizAttempts(attempts: QuizAttemptRecord[]): QuizStatistics {
  const studentIds = new Set(attempts.map((attempt) => attempt.studentUserId));
  const passedStudentIds = new Set(attempts.filter((attempt) => attempt.hasPassed).map((attempt) => attempt.studentUserId));
  return {
    attemptCount: attempts.length,
    studentCount: studentIds.size,
    studentPassPercentage: calculatePercentage(passedStudentIds.size, studentIds.size),
    averageAttemptsPerStudent: studentIds.size === 0 ? 0 : Math.round((attempts.length / studentIds.size) * 10) / 10,
  };
}
