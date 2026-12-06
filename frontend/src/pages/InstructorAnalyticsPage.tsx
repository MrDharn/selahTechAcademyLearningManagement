import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { StarRatingDisplay } from '../components/StarRating';
import { StatusMessage } from '../components/StatusMessage';
import { extractErrorMessage, sendApiRequest } from '../services/applicationProgrammingInterfaceClient';
import type { AnalyticsOverviewResponse } from '../types/applicationTypes';
import { formatKoboAsCompactNaira, formatKoboAsNaira } from '../utilities/formattingUtilities';

/** Route: /instructor/analytics - all of the instructor's courses at a glance. */
export function InstructorAnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    sendApiRequest<AnalyticsOverviewResponse>('/instructor/analytics/overview')
      .then(setOverview)
      .catch((loadError) => setErrorMessage(extractErrorMessage(loadError)));
  }, []);

  return (
    <div className="page-container">
      <Link to="/instructor" className="muted-text">
        ← Instructor studio
      </Link>
      <h1>Analytics</h1>
      <StatusMessage messageKind="error" messageText={errorMessage} />
      {!overview && !errorMessage && <LoadingIndicator layoutVariant="section" />}

      {overview && (
        <>
          <div className="stat-grid">
            <div className="card stat-tile"><span className="stat-tile__value">{overview.totals.enrolledStudentCount}</span><span className="muted-text">Enrollments</span></div>
            <div className="card stat-tile"><span className="stat-tile__value">{overview.totals.completionPercentage}%</span><span className="muted-text">Completed the course ({overview.totals.completedStudentCount})</span></div>
            <div className="card stat-tile"><span className="stat-tile__value">{formatKoboAsCompactNaira(overview.totals.revenueInKobo)}</span><span className="muted-text">Revenue</span></div>
            <div className="card stat-tile"><span className="stat-tile__value">{overview.totals.unansweredQuestionCount}</span><span className="muted-text">Questions waiting</span></div>
          </div>

          <h2>Courses</h2>
          {overview.courses.length === 0 && <p className="muted-text">No courses yet.</p>}
          {overview.courses.length > 0 && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Students</th>
                    <th>Completed</th>
                    <th>Revenue</th>
                    <th>Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.courses.map((course) => (
                    <tr key={course.courseId}>
                      <td>
                        <Link to={`/instructor/analytics/${course.courseId}`}>{course.title}</Link>{' '}
                        {!course.isPublished && <span className="badge badge--neutral">Draft</span>}
                      </td>
                      <td>{course.enrolledStudentCount}</td>
                      <td>
                        {course.completedStudentCount} ({course.completionPercentage}%)
                      </td>
                      <td>{formatKoboAsNaira(course.revenueInKobo)}</td>
                      <td>
                        <StarRatingDisplay averageRating={course.averageRating} reviewCount={course.reviewCount} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
