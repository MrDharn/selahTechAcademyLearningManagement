/**
 * An administrator may remove a payment record only while it has not been processed:
 * PENDING (checkout started but never completed) or FAILED. A SUCCESSFUL payment is real money and
 * the student's receipt/enrollment depends on it, so it can never be deleted.
 */
export const DELETABLE_PAYMENT_STATUSES = ['PENDING', 'FAILED'] as const;

export function canAdministratorDeletePayment(paymentStatus: string): boolean {
  return (DELETABLE_PAYMENT_STATUSES as readonly string[]).includes(paymentStatus);
}
