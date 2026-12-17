import express from 'express';
import {
  checkIn,
  checkOut,
  getAttendance,
  getMyAttendance,
  getTodayAttendance
} from '../controllers/attendanceController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.post('/check-in', authorize('Employee'), checkIn);
router.patch('/:id/check-out', authorize('Employee'), checkOut);
router.get('/me', authorize('Employee'), getMyAttendance);
router.get('/today', authorize('Admin', 'HR', 'Manager'), getTodayAttendance);
router.get('/', authorize('Admin', 'HR', 'Manager'), getAttendance);

export default router;
