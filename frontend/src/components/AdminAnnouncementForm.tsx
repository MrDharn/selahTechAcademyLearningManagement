import { useEffect, useState, type FormEvent } from 'react';
import { StatusMessage } from './StatusMessage';
import { extractErrorMessage, sendApiRequest } from '../services/applicationProgrammingInterfaceClient';

type AnnouncementAudience = 'ALL_USERS' | 'ALL_STUDENTS' | 'ALL_INSTRUCTORS' | 'SCHOLARSHIP_FELLOWS' | 'COURSE_STUDENTS';

const AUDIENCE_OPTIONS: Array<{ value: AnnouncementAudience; label: string }> = [
  { value: 'SCHOLARSHIP_FELLOWS', label: 'Scholarship fellows (approved applicants)' },
  { value: 'ALL_STUDENTS', label: 'All students' },
  { value: 'ALL_INSTRUCTORS', label: 'All instructors' },
  { value: 'ALL_USERS', label: 'Everyone' },
  { value: 'COURSE_STUDENTS', label: 'Students of one course' },
];

/** Admin tool: send a message to a group. It shows in each person's bell (live) and can also be e-mailed. */
export function AdminAnnouncementForm() {
  const [audience, setAudience] = useState<AnnouncementAudience>('SCHOLARSHIP_FELLOWS');
  const [courseOptions, setCourseOptions] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [linkPath, setLinkPath] = useState('');
  const [alsoSendEmail, setAlsoSendEmail] = useState(false);
  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [maximumEmailRecipients, setMaximumEmailRecipients] = useState(250);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const needsCourse = audience === 'COURSE_STUDENTS';

  useEffect(() => {
    sendApiRequest<{ courses: Array<{ id: string; title: string }> }>('/admin/announcement-courses')
      .then((result) => setCourseOptions(result.courses))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setRecipientCount(null);
    if (needsCourse && !selectedCourseId) return;
    let wasCancelled = false;
    const courseQuery = needsCourse ? `&courseId=${encodeURIComponent(selectedCourseId)}` : '';
    sendApiRequest<{ recipientCount: number; maximumEmailRecipients: number }>(`/admin/announcement-audience?audience=${audience}${courseQuery}`)
      .then((result) => {
        if (wasCancelled) return;
        setRecipientCount(result.recipientCount);
        setMaximumEmailRecipients(result.maximumEmailRecipients);
      })
      .catch(() => undefined);
    return () => {
      wasCancelled = true;
    };
  }, [audience, selectedCourseId, needsCourse]);

  const handleSubmit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const audienceLabel = AUDIENCE_OPTIONS.find((option) => option.value === audience)?.label ?? audience;
    if (!window.confirm(`Send this announcement to ${recipientCount ?? 'the selected'} people (${audienceLabel})? It cannot be recalled.`)) return;

    setIsSending(true);
    try {
      const result = await sendApiRequest<{ recipientCount: number; emailQueued: boolean }>('/admin/announcements', {
        httpMethod: 'POST',
        jsonBody: {
          audience,
          courseId: needsCourse ? selectedCourseId : undefined,
          title: announcementTitle,
          message: announcementMessage,
          linkPath: linkPath.trim() || undefined,
          alsoSendEmail,
        },
      });
      setSuccessMessage(`Announcement sent to ${result.recipientCount} people${result.emailQueued ? ' (e-mails are going out now).' : '.'}`);
      setAnnouncementTitle('');
      setAnnouncementMessage('');
      setLinkPath('');
    } catch (sendError) {
      setErrorMessage(extractErrorMessage(sendError));
    } finally {
      setIsSending(false);
    }
  };

  const isEmailTooLarge = alsoSendEmail && recipientCount !== null && recipientCount > maximumEmailRecipients;

  return (
    <form className="card announcement-form" onSubmit={handleSubmit}>
      <StatusMessage messageKind="error" messageText={errorMessage} />
      <StatusMessage messageKind="success" messageText={successMessage} />
      <div className="inline-form inline-form--wrap">
        <select value={audience} onChange={(changeEvent) => setAudience(changeEvent.target.value as AnnouncementAudience)}>
          {AUDIENCE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {needsCourse && (
          <select value={selectedCourseId} onChange={(changeEvent) => setSelectedCourseId(changeEvent.target.value)} required>
            <option value="">Choose a course…</option>
            {courseOptions.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        )}
        <span className="muted-text">{recipientCount === null ? '' : `Will reach ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'}`}</span>
      </div>
      <input placeholder="Title (shows in the bell)" value={announcementTitle} onChange={(changeEvent) => setAnnouncementTitle(changeEvent.target.value)} required minLength={3} maxLength={100} />
      <textarea
        placeholder="Message (the bell shows the first part; e-mail shows all of it)"
        value={announcementMessage}
        onChange={(changeEvent) => setAnnouncementMessage(changeEvent.target.value)}
        required
        minLength={3}
        maxLength={2000}
        rows={5}
      />
      <input placeholder="Optional page to open, for example /courses or /scholarship" value={linkPath} onChange={(changeEvent) => setLinkPath(changeEvent.target.value)} maxLength={200} />
      <label className="checkbox-row">
        <input type="checkbox" checked={alsoSendEmail} onChange={(changeEvent) => setAlsoSendEmail(changeEvent.target.checked)} /> Also send by e-mail (max {maximumEmailRecipients} people)
      </label>
      {isEmailTooLarge && <p className="muted-text">This audience is larger than the e-mail limit. Turn off e-mail or pick a smaller group.</p>}
      <button type="submit" className="button button--primary" disabled={isSending || isEmailTooLarge || (needsCourse && !selectedCourseId) || recipientCount === 0}>
        {isSending ? 'Sending…' : 'Send announcement'}
      </button>
    </form>
  );
}
