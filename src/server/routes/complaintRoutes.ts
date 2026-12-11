import { Router } from 'express';
import {
  createComplaint,
  getAdminComplaints,
  getStudentComplaints,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/my', requireAuth, requireRole('student'), getStudentComplaints);
router.post('/', requireAuth, requireRole('student'), createComplaint);

router.get('/admin', requireAuth, requireRole('admin'), getAdminComplaints);
router.patch('/:id', requireAuth, requireRole('admin'), updateComplaintStatus);

export default router;
