import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { announcementRequestSchema, isSafeInternalLinkPath } from '../rules/announcementRules';

describe('announcement rules', () => {
  it('only allows links inside the app', () => {
    assert.equal(isSafeInternalLinkPath('/courses'), true);
    assert.equal(isSafeInternalLinkPath('//evil.com'), false);
    assert.equal(isSafeInternalLinkPath('https://evil.com'), false);
    assert.equal(isSafeInternalLinkPath('courses'), false);
  });
  it('accepts a valid announcement', () => {
    const parsed = announcementRequestSchema.parse({ audience: 'SCHOLARSHIP_FELLOWS', title: 'Class starts', message: 'Classes begin Monday.' });
    assert.equal(parsed.alsoSendEmail, false);
  });
  it('needs a course for COURSE_STUDENTS and rejects outside links', () => {
    assert.equal(announcementRequestSchema.safeParse({ audience: 'COURSE_STUDENTS', title: 'Hello', message: 'Hello all' }).success, false);
    assert.equal(announcementRequestSchema.safeParse({ audience: 'ALL_USERS', title: 'Hello', message: 'Hello all', linkPath: 'https://x.com' }).success, false);
  });
});
