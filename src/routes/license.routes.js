const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/license.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.post('/verify', ctrl.verifyLicense); // public: for client apps to self-check
router.post('/', protect, authorize('OWNER'), ctrl.issueLicense);
router.get('/', protect, authorize('OWNER'), ctrl.listLicenses);
router.patch('/:id/revoke', protect, authorize('OWNER'), ctrl.revokeLicense);

module.exports = router;
