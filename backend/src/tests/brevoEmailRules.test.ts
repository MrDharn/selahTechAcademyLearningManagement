import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildBrevoSendRequestBody } from '../rules/brevoEmailRules';

describe('buildBrevoSendRequestBody', () => {
  it('maps an outgoing e-mail to the Brevo request shape', () => {
    const requestBody = buildBrevoSendRequestBody({
      senderName: 'Selah Tech Academy',
      senderEmailAddress: 'no-reply@example.com',
      recipientEmailAddress: 'student@example.com',
      subject: 'Welcome',
      htmlBody: '<p>Hi</p>',
      plainTextBody: 'Hi',
    });
    assert.deepEqual(requestBody, {
      sender: { name: 'Selah Tech Academy', email: 'no-reply@example.com' },
      to: [{ email: 'student@example.com' }],
      subject: 'Welcome',
      htmlContent: '<p>Hi</p>',
      textContent: 'Hi',
    });
  });
});
