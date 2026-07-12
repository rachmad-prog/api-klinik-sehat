const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/upload.controller');
const { protect } = require('../middleware/auth.middleware');
const { uploadArticle } = require('../middleware/upload.middleware');

router.post('/', protect, uploadArticle.single('file'), ctrl.uploadSingle);
router.delete('/', protect, ctrl.deleteFile);

module.exports = router;
