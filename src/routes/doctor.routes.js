const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/doctor.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadDoctor } = require('../middleware/upload.middleware');

router.get('/', ctrl.getAll);
router.get('/:slug', ctrl.getBySlug);
router.post('/', protect, authorize('OWNER', 'ADMIN'), uploadDoctor.single('photo'), ctrl.create);
router.put('/:id', protect, authorize('OWNER', 'ADMIN'), uploadDoctor.single('photo'), ctrl.update);
router.delete('/:id', protect, authorize('OWNER', 'ADMIN'), ctrl.remove);

module.exports = router;
