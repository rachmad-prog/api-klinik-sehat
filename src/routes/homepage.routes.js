const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/homepage.controller');
const { protect } = require('../middleware/auth.middleware');
const { uploadArticle } = require('../middleware/upload.middleware');

const upload = uploadArticle; // reuse same multer config (image only, 5MB)

// ── Hero Slides ──────────────────────────────────
// GET publik (halaman depan)
router.get('/hero', ctrl.getHeroSlides);
// CRUD butuh auth admin/owner
router.post('/hero', protect, upload.single('image'), ctrl.createHeroSlide);
router.put('/hero/:id', protect, upload.single('image'), ctrl.updateHeroSlide);
router.delete('/hero/:id', protect, ctrl.deleteHeroSlide);

// ── Partners ─────────────────────────────────────
router.get('/partners', ctrl.getPartners);
router.post('/partners', protect, upload.single('logo'), ctrl.createPartner);
router.put('/partners/:id', protect, upload.single('logo'), ctrl.updatePartner);
router.delete('/partners/:id', protect, ctrl.deletePartner);

// ── Gallery Images ────────────────────────────────
router.get('/gallery', ctrl.getGalleryImages);
router.post('/gallery', protect, upload.single('image'), ctrl.createGalleryImage);
router.put('/gallery/:id', protect, upload.single('image'), ctrl.updateGalleryImage);
router.delete('/gallery/:id', protect, ctrl.deleteGalleryImage);

module.exports = router;
