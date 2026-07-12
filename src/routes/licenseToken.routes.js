const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const {
  generateToken,
  getAllTokens,
  getTokenDetail,
  verifyToken,
  suspendToken,
  extendToken,
} = require('../controllers/licenseToken.controller');

const router = express.Router();

// Protected routes (require authentication)
router.post('/generate', authMiddleware, generateToken);
router.get('/all', authMiddleware, getAllTokens);
router.get('/:tokenId', authMiddleware, getTokenDetail);
router.post('/:tokenId/suspend', authMiddleware, suspendToken);
router.post('/:tokenId/extend', authMiddleware, extendToken);

// Public verification endpoint (no auth required)
router.post('/verify', verifyToken);

module.exports = router;
