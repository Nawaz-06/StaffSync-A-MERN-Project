import express from 'express';
import {
  cancelLeaveRequest,
  createLeaveRequest,
  decideLeaveRequest,
  getLeaveRequests,
  getMyLeaveRequests
} from '../controllers/leaveController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.post('/', authorize('Employee'), createLeaveRequest);
router.get('/me', authorize('Employee'), getMyLeaveRequests);
router.get('/', authorize('Admin', 'HR', 'Manager'), getLeaveRequests);
router.patch('/:id/decision', authorize('Admin', 'HR', 'Manager'), decideLeaveRequest);
router.patch('/:id/cancel', authorize('Employee'), cancelLeaveRequest);

export default router;
