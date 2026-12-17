import express from 'express';
import {
  createReview,
  getMyReviews,
  getReview,
  getReviews,
  updateReview
} from '../controllers/performanceController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.get('/me', authorize('Employee'), getMyReviews);
router.get('/', authorize('Admin', 'HR', 'Manager'), getReviews);
router.post('/', authorize('Admin', 'HR', 'Manager'), createReview);
router.get('/:id', authorize('Admin', 'HR', 'Manager', 'Employee'), getReview);
router.patch('/:id', authorize('Admin', 'HR', 'Manager'), updateReview);
export default router;
