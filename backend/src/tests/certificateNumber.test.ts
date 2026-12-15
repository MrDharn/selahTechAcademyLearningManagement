import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCertificateFileName,
  calculateRegistrationSequenceNumber,
  determineCourseCode,
  formatCertificateNumber,
} from '../rules/certificateNumberRules';

describe('certificate course codes', () => {
  it('maps every offered course', () => {
    assert.equal(determineCourseCode('Cyber Security', 'Cyber Security & Ethical Hacking (+AI)'), 'CYS');
    assert.equal(determineCourseCode('Web Development', 'Full-Stack Web Development'), 'WEB');
    assert.equal(determineCourseCode('Forex Trading', 'Forex Trading'), 'FXT');
    assert.equal(determineCourseCode('Data Analysis', 'Data Analysis (+AI)'), 'DTA');
    assert.equal(determineCourseCode('Software Engineering', 'Software Engineering'), 'SWE');
    assert.equal(determineCourseCode('AI Automation', 'AI Automation'), 'AIA');
    assert.equal(determineCourseCode('Digital Literacy', 'Digital Literacy'), 'DGL');
  });
  it('falls back to the title, then to GEN', () => {
    assert.equal(determineCourseCode('General', 'Intro to Web Development'), 'WEB');
    assert.equal(determineCourseCode('General', 'Cooking'), 'GEN');
  });
});

describe('certificate number', () => {
  it('formats like the example', () => {
    assert.equal(formatCertificateNumber('WEB', 2027, 200), 'WEB/STA/27/200');
    assert.equal(formatCertificateNumber('CYS', 2026, 1), 'CYS/STA/26/001');
    assert.equal(formatCertificateNumber('DTA', 2026, 1234), 'DTA/STA/26/1234');
  });
  it('makes a safe file name', () => {
    assert.equal(buildCertificateFileName('WEB/STA/27/200'), 'WEB-STA-27-200.pdf');
  });
});

describe('registration sequence', () => {
  const at = (iso: string, id: string) => ({ enrolledAt: new Date(iso), id });
  it('counts earlier registrations', () => {
    const others = [at('2027-01-01T00:00:00Z', 'a'), at('2027-02-01T00:00:00Z', 'b'), at('2027-04-01T00:00:00Z', 'd')];
    assert.equal(calculateRegistrationSequenceNumber(at('2027-03-01T00:00:00Z', 'c'), others), 3);
    assert.equal(calculateRegistrationSequenceNumber(at('2027-01-01T00:00:00Z', 'a'), []), 1);
  });
  it('breaks ties by id', () => {
    assert.equal(calculateRegistrationSequenceNumber(at('2027-01-01T00:00:00Z', 'b'), [at('2027-01-01T00:00:00Z', 'a')]), 2);
  });
});
