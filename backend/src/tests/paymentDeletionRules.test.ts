import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canAdministratorDeletePayment } from '../rules/paymentDeletionRules';

describe('canAdministratorDeletePayment', () => {
  it('allows deleting payments that were never processed', () => {
    assert.equal(canAdministratorDeletePayment('PENDING'), true);
    assert.equal(canAdministratorDeletePayment('FAILED'), true);
  });
  it('never allows deleting a successful payment', () => {
    assert.equal(canAdministratorDeletePayment('SUCCESSFUL'), false);
  });
  it('refuses unknown statuses', () => {
    assert.equal(canAdministratorDeletePayment(''), false);
  });
});
