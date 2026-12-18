import { Router } from 'express';
import { prismaDatabaseClient } from '../database/prismaDatabaseClient';
import { accountRoutes } from './accountRoutes';
import { adminPaymentCleanupRoutes } from './adminPaymentCleanupRoutes';
import { adminRoutes } from './adminRoutes';
import { authenticationRoutes } from './authenticationRoutes';
import { certificateVerificationRoutes } from './certificateVerificationRoutes';
import { courseCatalogRoutes } from './courseCatalogRoutes';
import { enrollmentPaymentRoutes } from './enrollmentPaymentRoutes';
import { instructorRoutes } from './instructorRoutes';
import { learningRoutes } from './learningRoutes';
import { notificationRoutes } from './notificationRoutes';
import { scholarshipRoutes } from './scholarshipRoutes';

export const applicationRoutes = Router();

applicationRoutes.get('/health', (_request, response) => {
  response.json({ status: 'ok', serviceName: 'selahtech-academy-lms-backend' });
});

// For cron services that limit the response size: answers with an empty body (204 No Content).
applicationRoutes.get('/ping', (_request, response) => {
  response.status(204).end();
});

// Point the uptime/cron job here: it keeps the server awake AND counts as database activity, so a free Supabase
// project is never paused for inactivity. Render's own health check stays on the plain /health above.
applicationRoutes.get('/health/database', async (_request, response) => {
  try {
    // Answer within 8 seconds even if the database hangs: cron services give up after 30 seconds and count that as a failure.
    await Promise.race([
      prismaDatabaseClient.$queryRaw`SELECT 1`,
      new Promise((_resolve, reject) => setTimeout(() => reject(new Error('Database check timed out')), 8000)),
    ]);
    response.json({ status: 'ok', database: 'reachable' });
  } catch (databaseError) {
    console.error('[database health check failed]', databaseError);
    response.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

applicationRoutes.use('/authentication', authenticationRoutes);
applicationRoutes.use('/account', accountRoutes);
applicationRoutes.use('/courses', courseCatalogRoutes);
applicationRoutes.use('/certificate-verification', certificateVerificationRoutes);
applicationRoutes.use('/payments', enrollmentPaymentRoutes);
applicationRoutes.use('/learning', learningRoutes);
applicationRoutes.use('/notifications', notificationRoutes);
applicationRoutes.use('/scholarship', scholarshipRoutes);
applicationRoutes.use('/instructor', instructorRoutes);
applicationRoutes.use('/admin/payments', adminPaymentCleanupRoutes);
applicationRoutes.use('/admin', adminRoutes);
