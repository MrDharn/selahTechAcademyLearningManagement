import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { MonthlyBarChart } from '../components/MonthlyBarChart';
import { StarRatingDisplay } from '../components/StarRating';
import { StatusMessage } from '../components/StatusMessage';
import { extractErrorMessage, sendApiRequest } from '../services/applicationProgrammingInterfaceClient';
import type { CourseAnalyticsResponse } from '../types/applicationTypes';
import { formatKoboAsCompactNaira } from '../utilities/formattingUtilities';

/** Route: /instructor/analytics/:courseId - enrollments, completion and where students drop off. */
export function CourseAnalyticsPage() {
  const { courseId } = useParams();
  const [analytics, setAnalytics] = useState<CourseAnalyticsResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    sendApiRequest<CourseAnalyticsResponse>(`/instructor/courses/${courseId}/analytics`)
      .then(setAnalytics)
      .catch((loadError) => setErrorMessage(extractErrorMessage(loadError)));
  }, [courseId]);

  if (!analytics) {
    return <div className="page-container">{errorMessage ? <StatusMessage messageKind="error" messageText={errorMessage} /> : <LoadingIndicator layoutVariant="section" />}</div>;
  }

  const { headline, lessonFunnel } = analytics;
  const biggestDropOffLesson = lessonFunnel.find((lesson) => lesson.isBiggestDropOff);

  return (
    <div className="page-container">
      <Link to="/instructor/analytics" className="muted-text">
        ← All analytics
      </Link>
      <div className="row-spaced">
        <h1>{analytics.course.title}</h1>
        <Link to={`/instructor/courses/${analytics.course.courseId}`} className="button button--secondary">
          Edit course
        </Link>
      </div>

      <div className="stat-grid">
        <div className="card stat-tile"><span className="stat-tile__value">{headline.enrolledStudentCount}</span><span className="muted-text">Enrolled ({headline.scholarshipStudentCount} on scholarship)</span></div>
        <div className="card stat-tile"><span className="stat-tile__value">{headline.completionPercentage}%</span><span className="muted-text">Completed ({headline.completedStudentCount})</span></div>
        <div className="card stat-tile"><span className="stat-tile__value">{formatKoboAsCompactNaira(headline.revenueInKobo)}</span><span className="muted-text">Revenue · {headline.renewalCount} renewals · {headline.retakeCount} retakes</span></div>
        <div className="card stat-tile"><StarRatingDisplay averageRating={headline.averageRating} reviewCount={headline.reviewCount} /><span className="muted-text">Rating</span></div>
      </div>
      <p className="muted-text">
        Access right now: {headline.activeStudentCount} active · {headline.gracePeriodStudentCount} in grace period · {headline.expiredStudentCount} expired.
        {headline.unansweredQuestionCount > 0 && ` ${headline.unansweredQuestionCount} question(s) are waiting for an answer in the course editor.`}
      </p>

      <div className="chart-pair">
        <MonthlyBarChart chartTitle="New enrollments per month" bars={analytics.enrollmentTrend.map((month) => ({ label: month.monthLabel, value: month.count, valueLabel: String(month.count) }))} />
        <MonthlyBarChart chartTitle="Revenue per month" bars={analytics.revenueTrend.map((month) => ({ label: month.monthLabel, value: month.amountInKobo, valueLabel: formatKoboAsCompactNaira(month.amountInKobo) }))} />
      </div>

      <h2>Where students drop off</h2>
      {lessonFunnel.length === 0 && <p className="muted-text">Add lessons to see this.</p>}
      {biggestDropOffLesson && (
        <StatusMessage
          messageKind="warning"
          messageText={`Biggest drop-off: lesson ${biggestDropOffLesson.positionInCourse}, “${biggestDropOffLesson.lessonTitle}”. ${biggestDropOffLesson.lostStudentCount} of ${biggestDropOffLesson.reachedStudentCount} students who reached it have not finished it (${biggestDropOffLesson.dropOffPercentage}%). Consider a shorter video, clearer explanation or an easier quiz.`}
        />
      )}
      {lessonFunnel.length > 0 && (
        <div className="card funnel-list">
          {lessonFunnel.map((lesson) => (
            <div key={lesson.lessonId} className={lesson.isBiggestDropOff ? 'funnel-row funnel-row--worst' : 'funnel-row'}>
              <div className="funnel-row__title">
                <strong>
                  {lesson.positionInCourse}. {lesson.lessonTitle}
                </strong>
                <span className="muted-text">
                  {lesson.completedStudentCount} of {lesson.eligibleStudentCount} finished
                  {lesson.lostStudentCount > 0 && ` · ${lesson.lostStudentCount} stuck here (${lesson.dropOffPercentage}%)`}
                  {lesson.quiz && lesson.quiz.studentCount > 0 && ` · quiz: ${lesson.quiz.studentPassPercentage}% passed, ${lesson.quiz.averageAttemptsPerStudent} attempts each`}
                </span>
              </div>
              <div className="funnel-row__track" aria-hidden="true">
                <div className="funnel-row__fill" style={{ width: `${lesson.completionPercentageOfEligible}%` }} />
              </div>
              <span className="funnel-row__percentage">{lesson.completionPercentageOfEligible}%</span>
            </div>
          ))}
        </div>
      )}
      <p className="muted-text">Students on the scholarship program are only counted for the sections included in it. “Stuck here” means the student finished the previous lesson but not this one.</p>
    </div>
  );
}
