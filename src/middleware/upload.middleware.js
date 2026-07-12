const multer = require('multer');

// Files are kept in memory as a Buffer, then streamed to Cloudinary manually
// (see src/config/cloudinary.js -> uploadBufferToCloudinary). This avoids relying
// on multer-storage-cloudinary, which is unmaintained for cloudinary v2.
const storage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowed.includes(file.mimetype)) {
    return cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.'));
  }
  cb(null, true);
};

const uploadService = multer({ storage, fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadDoctor = multer({ storage, fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadArticle = multer({ storage, fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = { uploadService, uploadDoctor, uploadArticle };
