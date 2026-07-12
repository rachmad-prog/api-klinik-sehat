const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/login', ctrl.login);
router.post('/refresh', ctrl.refresh);
router.get('/me', protect, ctrl.me);
router.post('/change-password', protect, ctrl.changePassword);

module.exports = router;
