import { z } from 'zod';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { DELETABLE_PAYMENT_STATUSES } from '../rules/paymentDeletionRules';
import { ApplicationError } from '../utilities/ApplicationError';
import { asyncRequestHandler } from '../utilities/asyncRequestHandler';

/**
 * Administrator only: removes a payment record that was never processed (PENDING or FAILED).
 * The status check is part of the delete itself, so a payment that Paystack confirms a moment earlier can not be deleted by mistake.
 */
export const deleteUnprocessedPayment = asyncRequestHandler(async (request, response) => {
  const requestingUser = await prismaDatabaseClient.user.findUnique({
    where: { id: request.authenticatedUser!.userId },
    select: { userRole: true, isAccountActive: true },
  });
  if (!requestingUser || !requestingUser.isAccountActive || requestingUser.userRole !== 'ADMIN') {
    throw new ApplicationError(403, 'Only administrators can delete payment records.', 'ADMIN_ONLY');
  }

  const { paymentId } = z.object({ paymentId: z.string().uuid() }).parse(request.params);

  let numberOfDeletedPayments: number;
  try {
    const deletionResult = await prismaDatabaseClient.payment.deleteMany({
      where: { id: paymentId, paymentStatus: { in: [...DELETABLE_PAYMENT_STATUSES] } },
    });
    numberOfDeletedPayments = deletionResult.count;
  } catch (deletionError) {
    // P2003: another record still points at this payment.
    if ((deletionError as { code?: string }).code === 'P2003') {
      throw new ApplicationError(409, 'This payment is linked to other records and cannot be deleted.', 'PAYMENT_IN_USE');
    }
    throw deletionError;
  }

  if (numberOfDeletedPayments === 0) {
    const stillExistingPayment = await prismaDatabaseClient.payment.findUnique({ where: { id: paymentId }, select: { id: true } });
    if (!stillExistingPayment) throw new ApplicationError(404, 'Payment not found.', 'PAYMENT_NOT_FOUND');
    throw new ApplicationError(409, 'This payment has already been processed and cannot be deleted.', 'PAYMENT_ALREADY_PROCESSED');
  }

  response.status(204).send();
});
