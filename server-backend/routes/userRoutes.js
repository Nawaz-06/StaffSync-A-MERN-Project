import express from 'express';
import {
  createUser,
  deactivateUser,
  getUsers,
  updateUser
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect, authorize('Admin'));
router.get('/', getUsers);
router.post('/', createUser);
router.patch('/:id', updateUser);
router.delete('/:id', deactivateUser);
export default router;
