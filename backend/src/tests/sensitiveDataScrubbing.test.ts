import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { scrubSensitiveDataFromErrorEvent } from '../rules/sensitiveDataScrubbingRules';

describe('scrubSensitiveDataFromErrorEvent', () => {
  it('removes credentials, bodies, cookies, query strings and the user', () => {
    const scrubbed = scrubSensitiveDataFromErrorEvent({
      message: 'boom',
      user: { email: 'a@b.com' },
      request: {
        url: 'https://site/api/auth/reset-password?token=secret',
        query_string: 'token=secret',
        cookies: { session: 'x' },
        data: { password: 'hunter2' },
        headers: { Authorization: 'Bearer abc', 'X-Paystack-Signature': 'sig', 'User-Agent': 'jest', Cookie: 'a=b' },
      },
    });
    assert.equal(scrubbed.message, 'boom');
    assert.equal(scrubbed.user, undefined);
    assert.equal(scrubbed.request?.url, 'https://site/api/auth/reset-password');
    assert.equal(scrubbed.request?.data, undefined);
    assert.equal(scrubbed.request?.cookies, undefined);
    assert.equal(scrubbed.request?.query_string, undefined);
    assert.deepEqual(scrubbed.request?.headers, { 'User-Agent': 'jest' });
  });
  it('leaves events without a request alone', () => {
    assert.deepEqual(scrubSensitiveDataFromErrorEvent({ message: 'x' }), { message: 'x' });
  });
});
