import express from 'express';
import { createShift, deleteShift, getShifts, updateShift } from '../controllers/shiftController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.get('/', getShifts);
router.post('/', authorize('Admin', 'HR'), createShift);
router.patch('/:id', authorize('Admin', 'HR'), updateShift);
router.delete('/:id', authorize('Admin', 'HR'), deleteShift);
export default router;
