const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/service.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadService } = require('../middleware/upload.middleware');

router.get('/', ctrl.getAll);
router.get('/:slug', ctrl.getBySlug);
router.post('/', protect, authorize('OWNER', 'ADMIN'), uploadService.single('thumbnail'), ctrl.create);
router.put('/:id', protect, authorize('OWNER', 'ADMIN'), uploadService.single('thumbnail'), ctrl.update);
router.delete('/:id', protect, authorize('OWNER', 'ADMIN'), ctrl.remove);

module.exports = router;
