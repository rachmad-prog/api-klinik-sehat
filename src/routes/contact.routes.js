const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/contact.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.post('/', ctrl.create);
router.get('/', protect, authorize('OWNER', 'ADMIN'), ctrl.getAll);
router.patch('/:id/status', protect, authorize('OWNER', 'ADMIN'), ctrl.updateStatus);
router.delete('/:id', protect, authorize('OWNER', 'ADMIN'), ctrl.remove);

module.exports = router;
