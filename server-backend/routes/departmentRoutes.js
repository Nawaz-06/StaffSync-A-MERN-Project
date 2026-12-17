import express from 'express';
import {
  createDepartment,
  deleteDepartment,
  getDepartment,
  getDepartments,
  updateDepartment
} from '../controllers/departmentController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/', getDepartments);
router.post('/', authorize('Admin', 'HR'), createDepartment);
router.get('/:id', getDepartment);
router.patch('/:id', authorize('Admin', 'HR'), updateDepartment);
router.delete('/:id', authorize('Admin', 'HR'), deleteDepartment);

export default router;
