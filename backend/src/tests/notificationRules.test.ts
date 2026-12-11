import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatServerSentEvent, shortenNotificationText } from '../rules/notificationRules';

describe('formatServerSentEvent', () => {
  it('writes the event name, a JSON data line and a blank line', () => {
    assert.equal(formatServerSentEvent('notification', { id: '1', title: 'Hi' }), 'event: notification\ndata: {"id":"1","title":"Hi"}\n\n');
  });
  it('keeps line breaks inside the data on one line (they are escaped by JSON)', () => {
    assert.equal(formatServerSentEvent('x', { text: 'a\nb' }).split('\n').length, 4);
  });
});

describe('shortenNotificationText', () => {
  it('leaves short text alone and collapses whitespace', () => {
    assert.equal(shortenNotificationText('  hello \n world ', 50), 'hello world');
  });
  it('cuts long text with an ellipsis within the limit', () => {
    const shortened = shortenNotificationText('a'.repeat(200), 20);
    assert.equal(shortened.length, 20);
    assert.equal(shortened.endsWith('\u2026'), true);
  });
});
