import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  getSavedJobs,
  toggleSavedJob,
  googleAuth,
  recordConsent,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/consent', protect, recordConsent);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.get('/saved-jobs', protect, getSavedJobs);
router.put('/saved-jobs/:jobId', protect, toggleSavedJob);

export default router;
