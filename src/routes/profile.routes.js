const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const {
  getProfile,
  updateProfile,
  changePassword,
  updateEmail,
} = require('../controllers/profile.controller');

const router = express.Router();

// Get current user profile
router.get('/me', authMiddleware, getProfile);

// Update profile
router.put('/update', authMiddleware, updateProfile);

// Change password
router.post('/change-password', authMiddleware, changePassword);

// Update email
router.post('/update-email', authMiddleware, updateEmail);

module.exports = router;
