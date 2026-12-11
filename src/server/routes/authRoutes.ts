import { Router } from 'express';
import {
  confirmPasswordReset,
  getAdminStatus,
  getMe,
  login,
  registerStudent,
  requestPasswordReset,
  setupAdmin,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/admin-status', getAdminStatus);
router.post('/admin-setup', setupAdmin);
router.post('/register', registerStudent);
router.post('/login', login);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', confirmPasswordReset);
router.get('/me', requireAuth, getMe);

export default router;
