import { Router } from 'express';
import {
  listMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  openLiveNotificationStream,
} from '../controllers/notificationController';
import { requireAuthentication } from '../middleware/authenticationMiddleware';

export const notificationRoutes = Router();

notificationRoutes.use(requireAuthentication);
notificationRoutes.get('/', listMyNotifications);
notificationRoutes.get('/stream', openLiveNotificationStream);
notificationRoutes.post('/read-all', markAllNotificationsAsRead);
notificationRoutes.post('/:notificationId/read', markNotificationAsRead);
