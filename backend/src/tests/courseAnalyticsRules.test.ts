import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildLessonFunnel, buildMonthlyAmountTrend, buildMonthlyTrend, calculatePercentage, summarizeQuizAttempts } from '../rules/courseAnalyticsRules';

const lesson = (position: number, eligibleStudentCount: number, completedStudentCount: number) => ({
  lessonId: `l${position}`, lessonTitle: `Lesson ${position}`, positionInCourse: position, eligibleStudentCount, completedStudentCount,
});

describe('calculatePercentage', () => {
  it('rounds and guards against zero', () => {
    assert.equal(calculatePercentage(1, 3), 33);
    assert.equal(calculatePercentage(5, 0), 0);
  });
});

describe('buildLessonFunnel', () => {
  it('finds where students are lost and flags the worst lesson', () => {
    const rows = buildLessonFunnel([lesson(1, 10, 9), lesson(2, 10, 8), lesson(3, 10, 3), lesson(4, 10, 3)]);
    assert.deepEqual(rows.map((row) => row.reachedStudentCount), [10, 9, 8, 3]);
    assert.deepEqual(rows.map((row) => row.lostStudentCount), [1, 1, 5, 0]);
    assert.deepEqual(rows.map((row) => row.isBiggestDropOff), [false, false, true, false]);
    assert.equal(rows[2].dropOffPercentage, 63);
  });
  it('does not flag anything when too few students reached a lesson', () => {
    const rows = buildLessonFunnel([lesson(1, 2, 1), lesson(2, 2, 0)]);
    assert.ok(rows.every((row) => !row.isBiggestDropOff));
  });
  it('never reports negative losses', () => {
    const rows = buildLessonFunnel([lesson(1, 4, 1), lesson(2, 4, 3)]);
    assert.equal(rows[1].lostStudentCount, 0);
  });
});

describe('buildMonthlyTrend', () => {
  it('returns the last N months, oldest first, with zeros', () => {
    const now = new Date(Date.UTC(2026, 10, 25));
    const trend = buildMonthlyTrend([new Date(Date.UTC(2026, 10, 1, 12)), new Date(Date.UTC(2026, 10, 20)), new Date(Date.UTC(2026, 8, 5)), new Date(Date.UTC(2025, 0, 1))], now, 4);
    assert.deepEqual(trend.map((month) => month.monthKey), ['2026-08', '2026-09', '2026-10', '2026-11']);
    assert.deepEqual(trend.map((month) => month.count), [0, 1, 0, 2]);
    assert.equal(trend[3].monthLabel, 'Nov 2026');
  });
  it('uses Lagos time at month boundaries', () => {
    const trend = buildMonthlyTrend([new Date(Date.UTC(2026, 9, 31, 23, 30))], new Date(Date.UTC(2026, 10, 25)), 2);
    assert.deepEqual(trend.map((month) => month.count), [0, 1]); // 00:30 on 1 Nov in Lagos
  });
  it('crosses year boundaries', () => {
    const trend = buildMonthlyTrend([], new Date(Date.UTC(2026, 0, 15)), 3);
    assert.deepEqual(trend.map((month) => month.monthKey), ['2025-11', '2025-12', '2026-01']);
  });
});

describe('summarizeQuizAttempts', () => {
  it('counts students, passes and attempts per student', () => {
    const stats = summarizeQuizAttempts([
      { studentUserId: 'a', hasPassed: false }, { studentUserId: 'a', hasPassed: true }, { studentUserId: 'b', hasPassed: false },
    ]);
    assert.deepEqual(stats, { attemptCount: 3, studentCount: 2, studentPassPercentage: 50, averageAttemptsPerStudent: 1.5 });
  });
  it('handles no attempts', () => {
    assert.equal(summarizeQuizAttempts([]).studentPassPercentage, 0);
  });
});

describe('buildMonthlyAmountTrend', () => {
  it('adds amounts per month and ignores older payments', () => {
    const trend = buildMonthlyAmountTrend(
      [
        { date: new Date(Date.UTC(2026, 10, 2)), amountInKobo: 500000 },
        { date: new Date(Date.UTC(2026, 10, 20)), amountInKobo: 250000 },
        { date: new Date(Date.UTC(2026, 9, 3)), amountInKobo: 100000 },
        { date: new Date(Date.UTC(2020, 0, 1)), amountInKobo: 999 },
      ],
      new Date(Date.UTC(2026, 10, 25)),
      3,
    );
    assert.deepEqual(trend.map((month) => month.amountInKobo), [0, 100000, 750000]);
  });
});
