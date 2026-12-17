import express from 'express';
import {
  getAttendanceReport,
  getLeaveReport,
  getPayrollReport,
  getSummaryReport
} from '../controllers/reportController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.get('/summary', authorize('Admin', 'HR', 'Manager'), getSummaryReport);
router.get('/attendance', authorize('Admin', 'HR', 'Manager'), getAttendanceReport);
router.get('/leaves', authorize('Admin', 'HR', 'Manager'), getLeaveReport);
router.get('/payroll', authorize('Admin', 'HR'), getPayrollReport);
export default router;
