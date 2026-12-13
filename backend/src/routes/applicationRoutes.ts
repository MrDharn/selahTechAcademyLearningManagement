import { Router } from 'express';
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
