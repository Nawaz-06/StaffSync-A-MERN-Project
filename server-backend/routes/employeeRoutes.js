import express from 'express';
import {
  createEmployee,
  deleteEmployee,
  getEmployee,
  getEmployees,
  getMyEmployeeRecord,
  getMyTeam,
  updateEmployee
} from '../controllers/employeeController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/me', authorize('Employee'), getMyEmployeeRecord);
router.get('/team', authorize('Manager'), getMyTeam);
router.get('/', getEmployees);
router.post('/', authorize('Admin', 'HR'), createEmployee);
router.get('/:id', getEmployee);
router.patch('/:id', authorize('Admin', 'HR'), updateEmployee);
router.delete('/:id', authorize('Admin'), deleteEmployee);

export default router;
