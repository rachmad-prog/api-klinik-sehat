const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { uploadBufferToCloudinary, cloudinary } = require('../config/cloudinary');

// ─────────────────────────────────────────────
// HERO SLIDES
// ─────────────────────────────────────────────

async function getHeroSlides(req, res) {
  const publishedOnly = req.query.publishedOnly !== 'false';
  const where = publishedOnly ? { isPublished: true } : {};
  const items = await prisma.heroSlide.findMany({
    where,
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return success(res, { message: 'Hero slides fetched', data: items });
}

async function createHeroSlide(req, res) {
  const { eyebrow, title, description, order, isPublished } = req.body;
  if (!title) return error(res, { statusCode: 400, message: 'Judul slide wajib diisi' });

  const data = {
    eyebrow: eyebrow || null,
    title,
    description: description || null,
    order: order !== undefined ? Number(order) : 0,
    isPublished: isPublished !== undefined ? (isPublished === 'true' || isPublished === true) : true,
  };

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'hero_slides');
    data.image = uploaded.url;
    data.imageId = uploaded.publicId;
  }

  const item = await prisma.heroSlide.create({ data });
  return success(res, { statusCode: 201, message: 'Hero slide dibuat', data: item });
}

async function updateHeroSlide(req, res) {
  const { id } = req.params;
  const { eyebrow, title, description, order, isPublished } = req.body;

  const data = {};
  if (eyebrow !== undefined) data.eyebrow = eyebrow;
  if (title) data.title = title;
  if (description !== undefined) data.description = description;
  if (order !== undefined) data.order = Number(order);
  if (isPublished !== undefined) data.isPublished = isPublished === 'true' || isPublished === true;

  if (req.file) {
    // Hapus gambar lama dari Cloudinary
    const existing = await prisma.heroSlide.findUnique({ where: { id } });
    if (existing?.imageId) {
      await cloudinary.uploader.destroy(existing.imageId).catch(() => {});
    }
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'hero_slides');
    data.image = uploaded.url;
    data.imageId = uploaded.publicId;
  }

  const item = await prisma.heroSlide.update({ where: { id }, data });
  return success(res, { message: 'Hero slide diperbarui', data: item });
}

async function deleteHeroSlide(req, res) {
  const { id } = req.params;
  const existing = await prisma.heroSlide.findUnique({ where: { id } });
  if (!existing) return error(res, { statusCode: 404, message: 'Hero slide tidak ditemukan' });

  if (existing.imageId) {
    await cloudinary.uploader.destroy(existing.imageId).catch(() => {});
  }
  await prisma.heroSlide.delete({ where: { id } });
  return success(res, { message: 'Hero slide dihapus' });
}

// ─────────────────────────────────────────────
// PARTNERS
// ─────────────────────────────────────────────

async function getPartners(req, res) {
  const activeOnly = req.query.activeOnly !== 'false';
  const where = activeOnly ? { isActive: true } : {};
  const items = await prisma.partner.findMany({
    where,
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return success(res, { message: 'Partners fetched', data: items });
}

async function createPartner(req, res) {
  const { name, order, isActive } = req.body;
  if (!name) return error(res, { statusCode: 400, message: 'Nama rekanan wajib diisi' });

  const data = {
    name,
    order: order !== undefined ? Number(order) : 0,
    isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : true,
  };

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'partners');
    data.logo = uploaded.url;
    data.logoId = uploaded.publicId;
  }

  const item = await prisma.partner.create({ data });
  return success(res, { statusCode: 201, message: 'Partner dibuat', data: item });
}

async function updatePartner(req, res) {
  const { id } = req.params;
  const { name, order, isActive } = req.body;

  const data = {};
  if (name) data.name = name;
  if (order !== undefined) data.order = Number(order);
  if (isActive !== undefined) data.isActive = isActive === 'true' || isActive === true;

  if (req.file) {
    const existing = await prisma.partner.findUnique({ where: { id } });
    if (existing?.logoId) {
      await cloudinary.uploader.destroy(existing.logoId).catch(() => {});
    }
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'partners');
    data.logo = uploaded.url;
    data.logoId = uploaded.publicId;
  }

  const item = await prisma.partner.update({ where: { id }, data });
  return success(res, { message: 'Partner diperbarui', data: item });
}

async function deletePartner(req, res) {
  const { id } = req.params;
  const existing = await prisma.partner.findUnique({ where: { id } });
  if (!existing) return error(res, { statusCode: 404, message: 'Partner tidak ditemukan' });

  if (existing.logoId) {
    await cloudinary.uploader.destroy(existing.logoId).catch(() => {});
  }
  await prisma.partner.delete({ where: { id } });
  return success(res, { message: 'Partner dihapus' });
}

// ─────────────────────────────────────────────
// GALLERY IMAGES
// ─────────────────────────────────────────────

async function getGalleryImages(req, res) {
  const activeOnly = req.query.activeOnly !== 'false';
  const where = activeOnly ? { isActive: true } : {};
  const items = await prisma.galleryImage.findMany({
    where,
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return success(res, { message: 'Gallery images fetched', data: items });
}

async function createGalleryImage(req, res) {
  if (!req.file) return error(res, { statusCode: 400, message: 'Gambar wajib diupload' });

  const { caption, order, isActive } = req.body;
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gallery');

  const data = {
    url: uploaded.url,
    publicId: uploaded.publicId,
    caption: caption || null,
    order: order !== undefined ? Number(order) : 0,
    isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : true,
  };

  const item = await prisma.galleryImage.create({ data });
  return success(res, { statusCode: 201, message: 'Gambar galeri ditambahkan', data: item });
}

async function updateGalleryImage(req, res) {
  const { id } = req.params;
  const { caption, order, isActive } = req.body;

  const data = {};
  if (caption !== undefined) data.caption = caption;
  if (order !== undefined) data.order = Number(order);
  if (isActive !== undefined) data.isActive = isActive === 'true' || isActive === true;

  if (req.file) {
    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (existing?.publicId) {
      await cloudinary.uploader.destroy(existing.publicId).catch(() => {});
    }
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gallery');
    data.url = uploaded.url;
    data.publicId = uploaded.publicId;
  }

  const item = await prisma.galleryImage.update({ where: { id }, data });
  return success(res, { message: 'Gambar galeri diperbarui', data: item });
}

async function deleteGalleryImage(req, res) {
  const { id } = req.params;
  const existing = await prisma.galleryImage.findUnique({ where: { id } });
  if (!existing) return error(res, { statusCode: 404, message: 'Gambar tidak ditemukan' });

  if (existing.publicId) {
    await cloudinary.uploader.destroy(existing.publicId).catch(() => {});
  }
  await prisma.galleryImage.delete({ where: { id } });
  return success(res, { message: 'Gambar galeri dihapus' });
}

module.exports = {
  // Hero
  getHeroSlides: asyncHandler(getHeroSlides),
  createHeroSlide: asyncHandler(createHeroSlide),
  updateHeroSlide: asyncHandler(updateHeroSlide),
  deleteHeroSlide: asyncHandler(deleteHeroSlide),
  // Partners
  getPartners: asyncHandler(getPartners),
  createPartner: asyncHandler(createPartner),
  updatePartner: asyncHandler(updatePartner),
  deletePartner: asyncHandler(deletePartner),
  // Gallery
  getGalleryImages: asyncHandler(getGalleryImages),
  createGalleryImage: asyncHandler(createGalleryImage),
  updateGalleryImage: asyncHandler(updateGalleryImage),
  deleteGalleryImage: asyncHandler(deleteGalleryImage),
};
