import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildScholarshipDecisionEmail } from '../services/emailTemplates';

const baseDetails = {
  recipientEmailAddress: 'student@example.com',
  studentFullName: 'Demo Student',
  courseTitle: 'Web Development',
  reviewerNote: null,
  registrationFeeInKobo: 2250000,
  scholarshipPageUrl: 'https://example.com/scholarship',
};

describe('scholarship decision e-mail', () => {
  it('tells an approved student about the registration fee', () => {
    const email = buildScholarshipDecisionEmail({ ...baseDetails, wasApproved: true });
    assert.match(email.subject, /approved/i);
    assert.match(email.plainTextBody, /22,500/);
  });
  it('tells a rejected student and includes the reviewer note, escaped', () => {
    const email = buildScholarshipDecisionEmail({ ...baseDetails, wasApproved: false, reviewerNote: 'Try <again> later' });
    assert.match(email.subject, /update/i);
    assert.match(email.htmlBody, /Try &lt;again&gt; later/);
    assert.match(email.plainTextBody, /not approved/);
  });
});
