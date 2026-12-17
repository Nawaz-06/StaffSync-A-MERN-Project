import express from 'express';
import {
  assignSchedule,
  deleteSchedule,
  getMySchedule,
  getSchedules,
  updateSchedule
} from '../controllers/scheduleController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.get('/me', authorize('Employee'), getMySchedule);
router.get('/', authorize('Admin', 'HR', 'Manager', 'Employee'), getSchedules);
router.post('/', authorize('Admin', 'HR', 'Manager'), assignSchedule);
router.patch('/:id', authorize('Admin', 'HR', 'Manager'), updateSchedule);
router.delete('/:id', authorize('Admin', 'HR', 'Manager'), deleteSchedule);
export default router;
