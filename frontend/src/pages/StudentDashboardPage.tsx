import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CourseThumbnail } from '../components/CourseThumbnail';
import { LoadingButtonContent } from '../components/LoadingButtonContent';
import { CourseCardSkeletons } from '../components/CourseCardSkeletons';
import { ProgressRing } from '../components/ProgressRing';
import { useAuthentication } from '../context/AuthenticationContext';
import { ProgressBar } from '../components/ProgressBar';
import { StatusMessage } from '../components/StatusMessage';
import { downloadAuthenticatedFile, extractErrorMessage, sendApiRequest } from '../services/applicationProgrammingInterfaceClient';
import type { EnrollmentSummary, PaymentStatus } from '../types/applicationTypes';
import { formatCalendarDate, formatKoboAsNaira } from '../utilities/formattingUtilities';

interface PaymentHistoryEntry {
  paymentId: string;
  courseTitle: string;
  paystackReference: string;
  amountInKobo: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

const ACCESS_STATUS_BADGE_CLASS: Record<EnrollmentSummary['accessStatus'], string> = {
  ACTIVE: 'badge--success',
  GRACE_PERIOD: 'badge--warning',
  EXPIRED: 'badge--danger',
};

type DashboardFilterKey = 'ALL' | 'IN_PROGRESS' | 'COMPLETED' | 'NEEDS_RENEWAL';

const DASHBOARD_FILTERS: { key: DashboardFilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'NEEDS_RENEWAL', label: 'Needs renewal' },
];

function isEnrollmentInProgress(enrollment: EnrollmentSummary): boolean {
  return enrollment.accessStatus !== 'EXPIRED' && enrollment.completionPercentage < 100;
}

function matchesDashboardFilter(enrollment: EnrollmentSummary, filterKey: DashboardFilterKey): boolean {
  switch (filterKey) {
    case 'IN_PROGRESS':
      return isEnrollmentInProgress(enrollment);
    case 'COMPLETED':
      return enrollment.completionPercentage === 100;
    case 'NEEDS_RENEWAL':
      return enrollment.accessStatus !== 'ACTIVE';
    default:
      return true;
  }
}

function getGreetingForCurrentHour(): string {
  const currentHour = new Date().getHours();
  if (currentHour < 12) return 'Good morning';
  if (currentHour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StudentDashboardPage() {
  const { currentUser } = useAuthentication();
  const [selectedFilter, setSelectedFilter] = useState<DashboardFilterKey>('ALL');
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[] | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [referenceOfReceiptBeingDownloaded, setReferenceOfReceiptBeingDownloaded] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      sendApiRequest<{ enrollments: EnrollmentSummary[] }>('/payments/enrollments/me'),
      sendApiRequest<{ payments: PaymentHistoryEntry[] }>('/payments/me'),
    ])
      .then(([enrollmentsResponse, paymentsResponse]) => {
        setEnrollments(enrollmentsResponse.enrollments);
        setPaymentHistory(paymentsResponse.payments);
      })
      .catch((loadError) => setErrorMessage(extractErrorMessage(loadError)));
  }, []);

  const handleDownloadReceipt = async (paystackReference: string) => {
    setErrorMessage(null);
    setReferenceOfReceiptBeingDownloaded(paystackReference);
    try {
      await downloadAuthenticatedFile(`/payments/receipts/${encodeURIComponent(paystackReference)}`, `receipt-${paystackReference}.pdf`);
    } catch (downloadError) {
      setErrorMessage(extractErrorMessage(downloadError));
    } finally {
      setReferenceOfReceiptBeingDownloaded(null);
    }
  };

  const filterCounts: Record<DashboardFilterKey, number> = {
    ALL: enrollments?.length ?? 0,
    IN_PROGRESS: enrollments?.filter((enrollment) => isEnrollmentInProgress(enrollment)).length ?? 0,
    COMPLETED: enrollments?.filter((enrollment) => enrollment.completionPercentage === 100).length ?? 0,
    NEEDS_RENEWAL: enrollments?.filter((enrollment) => enrollment.accessStatus !== 'ACTIVE').length ?? 0,
  };
  const visibleEnrollments = enrollments?.filter((enrollment) => matchesDashboardFilter(enrollment, selectedFilter));

  const totalLessonsCompleted = enrollments?.reduce((runningTotal, enrollment) => runningTotal + enrollment.completedLessonCount, 0) ?? 0;
  // "Continue learning" = the unfinished course with the most progress (a course you can still open).
  const courseToContinue = enrollments
    ?.filter((enrollment) => enrollment.accessStatus !== 'EXPIRED' && enrollment.completionPercentage < 100)
    .sort((firstEnrollment, secondEnrollment) => secondEnrollment.completionPercentage - firstEnrollment.completionPercentage)[0];

  const firstName = currentUser?.fullName.split(' ')[0] ?? '';

  return (
    <div className="page-container">
      <div className="dashboard-greeting">
        <div>
          <p className="muted-text">{getGreetingForCurrentHour()}</p>
          <h1>Welcome back, {firstName}</h1>
        </div>
        <Link to="/courses" className="button button--secondary">
          🔎 Browse courses
        </Link>
      </div>

      <StatusMessage messageKind="error" messageText={errorMessage} />
      {!enrollments && !errorMessage && <CourseCardSkeletons cardCount={3} />}

      {enrollments && enrollments.length > 0 && (
        <>
          {courseToContinue && (
            <section className="continue-card" aria-label="Continue learning">
              <ProgressRing completionPercentage={courseToContinue.completionPercentage} sizeInPixels={92} />
              <div className="continue-card__text">
                <p className="continue-card__eyebrow">{courseToContinue.completionPercentage === 0 ? 'Start learning' : 'Continue learning'}</p>
                <h2>{courseToContinue.courseTitle}</h2>
                <p>
                  {courseToContinue.completedLessonCount} of {courseToContinue.totalLessonCount} lessons done
                </p>
                <Link
                  to={courseToContinue.nextLessonIdToWatch ? `/learn/${courseToContinue.courseId}/lessons/${courseToContinue.nextLessonIdToWatch}` : `/learn/${courseToContinue.courseId}`}
                  className="button button--accent"
                >
                  {courseToContinue.completionPercentage === 0 ? '▶ Start the course' : '▶ Resume'}
                </Link>
              </div>
            </section>
          )}

          <div className="stat-grid">
            <div className="card stat-tile">
              <span className="stat-tile__value">{enrollments.length}</span>
              <span className="muted-text">Courses</span>
            </div>
            <div className="card stat-tile">
              <span className="stat-tile__value">{totalLessonsCompleted}</span>
              <span className="muted-text">Lessons completed</span>
            </div>
            <div className="card stat-tile">
              <span className="stat-tile__value">{filterCounts.COMPLETED}</span>
              <span className="muted-text">Courses finished</span>
            </div>
          </div>

          <div className="chip-row" role="tablist" aria-label="Filter my courses">
            {DASHBOARD_FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                role="tab"
                aria-selected={selectedFilter === filter.key}
                className={selectedFilter === filter.key ? 'chip chip--active' : 'chip'}
                onClick={() => setSelectedFilter(filter.key)}
              >
                {filter.label}
                <span className="chip__count">{filterCounts[filter.key]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {enrollments?.length === 0 && (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            🚀
          </span>
          <h2>Your learning journey starts here</h2>
          <p className="muted-text">You are not enrolled in any course yet.</p>
          <Link to="/courses" className="button button--primary">
            Browse courses
          </Link>
        </div>
      )}
      {visibleEnrollments?.length === 0 && enrollments && enrollments.length > 0 && <p className="muted-text">No courses in this view.</p>}

      <div className="course-grid">
        {visibleEnrollments?.map((enrollment) => (
          <div key={enrollment.enrollmentId} className="card course-card">
            <CourseThumbnail courseTitle={enrollment.courseTitle} thumbnailImageUrl={enrollment.thumbnailImageUrl} />
            <div className="course-card__body">
              <div className="enrollment-card__top">
                <h3>{enrollment.courseTitle}</h3>
                <div className="enrollment-card__badges">
                  <span className={`badge ${ACCESS_STATUS_BADGE_CLASS[enrollment.accessStatus]}`}>{enrollment.accessStatus.replace('_', ' ')}</span>
                  {enrollment.enrollmentType === 'SCHOLARSHIP' && <span className="badge badge--scholarship">Scholarship</span>}
                </div>
              </div>
              <ProgressBar completionPercentage={enrollment.completionPercentage} />
              <p className="muted-text">
                {enrollment.completedLessonCount} of {enrollment.totalLessonCount} lessons · {enrollment.completionPercentage}%
              </p>
              <p className="muted-text">
                Access until {formatCalendarDate(enrollment.accessExpiresAt)}
                {enrollment.accessStatus === 'GRACE_PERIOD' && ` (grace period ends ${formatCalendarDate(enrollment.gracePeriodEndsAt)})`}
              </p>

              {enrollment.accessStatus === 'EXPIRED' ? (
                <Link to={`/courses/${enrollment.courseId}`} className="button button--accent">
                  Renew access
                </Link>
              ) : (
                <div className="button-row">
                  <Link
                    to={enrollment.nextLessonIdToWatch ? `/learn/${enrollment.courseId}/lessons/${enrollment.nextLessonIdToWatch}` : `/learn/${enrollment.courseId}`}
                    className="button button--primary"
                  >
                    {enrollment.completionPercentage === 0 ? 'Start' : enrollment.completionPercentage === 100 ? 'Review' : 'Continue'}
                  </Link>
                  {enrollment.accessStatus === 'GRACE_PERIOD' && (
                    <Link to={`/courses/${enrollment.courseId}`} className="button button--accent">
                      Renew
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {paymentHistory.length > 0 && (
        <details className="collapsible-section">
          <summary>Payment history ({paymentHistory.length})</summary>
          <div className="card table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Course</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {paymentHistory.map((payment) => (
                  <tr key={payment.paymentId}>
                    <td>{formatCalendarDate(payment.createdAt)}</td>
                    <td>{payment.courseTitle}</td>
                    <td>{formatKoboAsNaira(payment.amountInKobo)}</td>
                    <td>{payment.paymentStatus}</td>
                    <td className="monospace-text">{payment.paystackReference}</td>
                    <td>
                      {payment.paymentStatus === 'SUCCESSFUL' && (
                        <button
                          type="button"
                          className="button button--secondary button--small"
                          disabled={referenceOfReceiptBeingDownloaded !== null}
                          onClick={() => void handleDownloadReceipt(payment.paystackReference)}
                        >
                          <LoadingButtonContent isLoading={referenceOfReceiptBeingDownloaded === payment.paystackReference} loadingText="Preparing receipt">
                            Receipt
                          </LoadingButtonContent>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
