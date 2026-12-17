import { Router } from 'express';
import {
  createUserAccountWithRole,
  getPlatformStatistics,
  getScholarshipProgramStatus,
  listAllPayments,
  listAllUsers,
  listScholarshipApplications,
  reviewScholarshipApplication,
  updateScholarshipProgramStatus,
  updateUserAccount,
} from '../controllers/adminController';
import { listCoursesForAnnouncements, previewAnnouncementAudience, sendAnnouncement } from '../controllers/adminAnnouncementController';
import { requireAuthentication } from '../middleware/authenticationMiddleware';
import { requireUserRole } from '../middleware/roleBasedAccessControlMiddleware';

export const adminRoutes = Router();

adminRoutes.use(requireAuthentication, requireUserRole('ADMIN'));

adminRoutes.get('/statistics', getPlatformStatistics);
adminRoutes.get('/users', listAllUsers);
adminRoutes.post('/users', createUserAccountWithRole);
adminRoutes.patch('/users/:userId', updateUserAccount);
adminRoutes.get('/payments', listAllPayments);
adminRoutes.get('/scholarship-program', getScholarshipProgramStatus);
adminRoutes.put('/scholarship-program', updateScholarshipProgramStatus);
adminRoutes.get('/scholarship-applications', listScholarshipApplications);
adminRoutes.patch('/scholarship-applications/:scholarshipApplicationId', reviewScholarshipApplication);
adminRoutes.get('/announcement-courses', listCoursesForAnnouncements);
adminRoutes.get('/announcement-audience', previewAnnouncementAudience);
adminRoutes.post('/announcements', sendAnnouncement);
