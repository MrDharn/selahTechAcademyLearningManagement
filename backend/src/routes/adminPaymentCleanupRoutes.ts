import { Router } from 'express';
import { deleteUnprocessedPayment } from '../controllers/adminPaymentCleanupController';
import { requireAuthentication } from '../middleware/authenticationMiddleware';

/** Mounted at /admin/payments before the main admin router. Only DELETE is handled here; other requests continue to adminRoutes. */
export const adminPaymentCleanupRoutes = Router();

adminPaymentCleanupRoutes.delete('/:paymentId', requireAuthentication, deleteUnprocessedPayment);
