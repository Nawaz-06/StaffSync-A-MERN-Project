import express from 'express';
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncements,
  updateAnnouncement
} from '../controllers/announcementController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.get('/', getAnnouncements);
router.post('/', authorize('Admin', 'HR'), createAnnouncement);
router.patch('/:id', authorize('Admin', 'HR'), updateAnnouncement);
router.delete('/:id', authorize('Admin', 'HR'), deleteAnnouncement);
export default router;
