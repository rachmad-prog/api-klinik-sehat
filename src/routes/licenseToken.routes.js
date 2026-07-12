const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const {
  generateToken,
  getAllTokens,
  getTokenDetail,
  getStatus,
  verifyToken,
  suspendToken,
  extendToken,
} = require('../controllers/licenseToken.controller');

const router = express.Router();

// Public endpoints (no auth required) — must be declared before the
// dynamic '/:tokenId' route below so they aren't swallowed by it.
router.get('/status', getStatus);
router.post('/verify', verifyToken);

// Protected routes (require authentication)
router.post('/generate', authMiddleware, generateToken);
router.get('/all', authMiddleware, getAllTokens);
router.get('/:tokenId', authMiddleware, getTokenDetail);
router.post('/:tokenId/suspend', authMiddleware, suspendToken);
router.post('/:tokenId/extend', authMiddleware, extendToken);

module.exports = router;
