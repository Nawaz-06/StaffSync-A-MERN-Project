import express from 'express';
import {
  createPayroll,
  getMyPayroll,
  getPayroll,
  getPayrollRecord,
  markPayrollPaid,
  updatePayroll
} from '../controllers/payrollController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/me', authorize('Employee'), getMyPayroll);
router.get('/', authorize('Admin', 'HR'), getPayroll);
router.post('/', authorize('Admin', 'HR'), createPayroll);
router.get('/:id', authorize('Admin', 'HR', 'Employee'), getPayrollRecord);
router.patch('/:id', authorize('Admin', 'HR'), updatePayroll);
router.post('/:id/mark-paid', authorize('Admin', 'HR'), markPayrollPaid);

export default router;
