const slugify = require('slugify');
const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

async function getAll(req, res) {
  const { page = 1, limit = 12, search = '', publishedOnly } = req.query;
  const take = Number(limit);
  const skip = (Number(page) - 1) * take;

  const where = {
    ...(publishedOnly === 'true' ? { isPublished: true } : {}),
    ...(search ? { title: { contains: String(search), mode: 'insensitive' } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.service.findMany({ where, orderBy: [{ order: 'asc' }, { createdAt: 'desc' }], skip, take }),
    prisma.service.count({ where }),
  ]);

  return success(res, {
    message: 'Services fetched',
    data: items,
    meta: { page: Number(page), limit: take, total, totalPages: Math.ceil(total / take) },
  });
}

async function getBySlug(req, res) {
  const item = await prisma.service.findUnique({ where: { slug: req.params.slug } });
  if (!item) return error(res, { statusCode: 404, message: 'Service not found' });
  return success(res, { message: 'Service fetched', data: item });
}

async function create(req, res) {
  const { title, excerpt, description, icon, order } = req.body;
  if (!title || !description) return error(res, { statusCode: 400, message: 'Title and description are required' });

  const slug = slugify(title, { lower: true, strict: true });
  const data = {
    title, excerpt, description, icon, slug,
    order: order ? Number(order) : 0,
  };
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'services');
    data.thumbnail = uploaded.url;
    data.thumbnailId = uploaded.publicId;
  }

  const item = await prisma.service.create({ data });
  return success(res, { statusCode: 201, message: 'Service created', data: item });
}

async function update(req, res) {
  const { id } = req.params;
  const { title, excerpt, description, icon, order, isPublished } = req.body;

  const data = { excerpt, description, icon };
  if (title) { data.title = title; data.slug = slugify(title, { lower: true, strict: true }); }
  if (order !== undefined) data.order = Number(order);
  if (isPublished !== undefined) data.isPublished = isPublished === 'true' || isPublished === true;
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'services');
    data.thumbnail = uploaded.url;
    data.thumbnailId = uploaded.publicId;
  }

  const item = await prisma.service.update({ where: { id }, data });
  return success(res, { message: 'Service updated', data: item });
}

async function remove(req, res) {
  await prisma.service.delete({ where: { id: req.params.id } });
  return success(res, { message: 'Service deleted' });
}

module.exports = {
  getAll: asyncHandler(getAll),
  getBySlug: asyncHandler(getBySlug),
  create: asyncHandler(create),
  update: asyncHandler(update),
  remove: asyncHandler(remove),
};
