import type { Response } from 'express';
import PDFDocument from 'pdfkit';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { buildStudentCourseProgress } from './courseProgressService';
import {
  buildCertificateFileName,
  calculateRegistrationSequenceNumber,
  determineCourseCode,
  formatCertificateNumber,
} from '../rules/certificateNumberRules';
import { drawCertificateOfCompletion, type CertificateDetails } from './certificatePdfRenderer';

/** Builds the next certificate ID (COURSECODE/STA/YY/NNN) from the student's registration order. */
async function buildCertificateNumberForEnrollment(studentUserId: string, courseId: string, retryOffset: number): Promise<string> {
  const studentEnrollment = await prismaDatabaseClient.enrollment.findUnique({
    where: { studentUserId_courseId: { studentUserId, courseId } },
    include: { course: { select: { category: true, title: true } } },
  });
  const enrolledAt = studentEnrollment?.enrolledAt ?? new Date();
  const registrationYear = enrolledAt.getUTCFullYear();
  const courseCode = determineCourseCode(studentEnrollment?.course.category ?? '', studentEnrollment?.course.title ?? '');

  const allCourses = await prismaDatabaseClient.course.findMany({ select: { id: true, category: true, title: true } });
  const courseIdsWithSameCode = allCourses
    .filter((course) => determineCourseCode(course.category, course.title) === courseCode)
    .map((course) => course.id);

  const enrollmentsInSameCodeAndYear = await prismaDatabaseClient.enrollment.findMany({
    where: {
      courseId: { in: courseIdsWithSameCode },
      enrolledAt: { gte: new Date(Date.UTC(registrationYear, 0, 1)), lt: new Date(Date.UTC(registrationYear + 1, 0, 1)) },
    },
    select: { id: true, enrolledAt: true },
  });

  const registrationSequenceNumber = studentEnrollment
    ? calculateRegistrationSequenceNumber(studentEnrollment, enrollmentsInSameCodeAndYear)
    : enrollmentsInSameCodeAndYear.length + 1;
  return formatCertificateNumber(courseCode, registrationYear, registrationSequenceNumber + retryOffset);
}

/** Issues the certificate once every lesson in the course is completed. Safe to call repeatedly. */
export async function issueCertificateIfStudentHasCompletedCourse(studentUserId: string, courseId: string) {
  const existingCertificate = await prismaDatabaseClient.certificate.findUnique({
    where: { studentUserId_courseId: { studentUserId, courseId } },
  });
  if (existingCertificate) return existingCertificate;

  const studentCourseProgress = await buildStudentCourseProgress(studentUserId, courseId);
  if (!studentCourseProgress.isCourseFullyCompleted) return null;

  // The number is unique in the database. If it clashes (very rare: an enrollment removed, or two issues at once),
  // move to the next free number instead of failing.
  for (let retryOffset = 0; retryOffset < 5; retryOffset += 1) {
    const certificateNumber = await buildCertificateNumberForEnrollment(studentUserId, courseId, retryOffset);
    try {
      return await prismaDatabaseClient.certificate.create({ data: { studentUserId, courseId, certificateNumber } });
    } catch (creationError) {
      const alreadyIssued = await prismaDatabaseClient.certificate.findUnique({
        where: { studentUserId_courseId: { studentUserId, courseId } },
      });
      if (alreadyIssued) return alreadyIssued;
      if ((creationError as { code?: string }).code !== 'P2002') throw creationError;
    }
  }
  throw new Error('Could not allocate a unique certificate number.');
}

export function streamCertificatePdfToResponse(
  certificateDetails: CertificateDetails,
  httpResponse: Response,
) {
  const certificateDocument = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });

  httpResponse.setHeader('Content-Type', 'application/pdf');
  httpResponse.setHeader('Content-Disposition', `attachment; filename="${buildCertificateFileName(certificateDetails.certificateNumber)}"`);
  certificateDocument.pipe(httpResponse);

  drawCertificateOfCompletion(certificateDocument, certificateDetails);

  certificateDocument.end();
}
