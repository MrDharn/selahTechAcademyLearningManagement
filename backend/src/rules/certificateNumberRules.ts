/**
 * Certificate IDs look like  WEB/STA/27/200
 *   WEB = course code, STA = Selah Tech Academy, 27 = batch (registration year), 200 = registration order (001, 002, ...).
 * Pure functions only, so they are easy to test.
 */

export const CERTIFICATE_ISSUER_CODE = 'STA';
export const FALLBACK_COURSE_CODE = 'GEN';

/** Each rule is checked in order against the course category and title (lower case). */
const COURSE_CODE_RULES: ReadonlyArray<{ courseCode: string; keywords: readonly string[] }> = [
  { courseCode: 'CYS', keywords: ['cyber', 'ethical hack', 'hacking'] },
  { courseCode: 'FXT', keywords: ['forex', 'trading', 'trader'] },
  { courseCode: 'DTA', keywords: ['data analysis', 'data analytics', 'data analyst'] },
  { courseCode: 'AIA', keywords: ['ai automation', 'automation'] },
  { courseCode: 'WEB', keywords: ['web development', 'web design', 'web dev', 'frontend', 'full-stack', 'full stack'] },
  { courseCode: 'SWE', keywords: ['software engineering', 'software development', 'software'] },
  { courseCode: 'DGL', keywords: ['digital literacy', 'computer literacy', 'digital skills'] },
];

/** The category is checked first (it is what the admin picked), then the title. */
export function determineCourseCode(courseCategory: string, courseTitle: string): string {
  for (const textToCheck of [courseCategory, courseTitle]) {
    const lowerCaseText = textToCheck.toLowerCase();
    const matchingRule = COURSE_CODE_RULES.find((rule) => rule.keywords.some((keyword) => lowerCaseText.includes(keyword)));
    if (matchingRule) return matchingRule.courseCode;
  }
  return FALLBACK_COURSE_CODE;
}

export function formatTwoDigitBatchYear(registrationYear: number): string {
  return String(registrationYear % 100).padStart(2, '0');
}

export function formatCertificateNumber(courseCode: string, registrationYear: number, registrationSequenceNumber: number): string {
  const paddedSequence = String(registrationSequenceNumber).padStart(3, '0');
  return `${courseCode}/${CERTIFICATE_ISSUER_CODE}/${formatTwoDigitBatchYear(registrationYear)}/${paddedSequence}`;
}

/** Slashes are not allowed in file names, so the PDF is saved as WEB-STA-27-200.pdf */
export function buildCertificateFileName(certificateNumber: string): string {
  return `${certificateNumber.replace(/[^A-Za-z0-9-]+/g, '-')}.pdf`;
}

/**
 * Registration order of one enrollment inside its course code and year: 1 + the number of enrollments
 * that registered before it. Ties on the same moment are broken by enrollment id so the order is stable.
 */
export function calculateRegistrationSequenceNumber(
  thisEnrollment: { enrolledAt: Date; id: string },
  otherEnrollmentsInSameCodeAndYear: ReadonlyArray<{ enrolledAt: Date; id: string }>,
): number {
  const earlierCount = otherEnrollmentsInSameCodeAndYear.filter((other) => {
    const difference = other.enrolledAt.getTime() - thisEnrollment.enrolledAt.getTime();
    return difference < 0 || (difference === 0 && other.id < thisEnrollment.id);
  }).length;
  return earlierCount + 1;
}
