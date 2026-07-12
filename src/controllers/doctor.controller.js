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
    ...(search ? { name: { contains: String(search), mode: 'insensitive' } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.doctor.findMany({ where, orderBy: [{ order: 'asc' }, { createdAt: 'desc' }], skip, take }),
    prisma.doctor.count({ where }),
  ]);

  return success(res, {
    message: 'Doctors fetched',
    data: items,
    meta: { page: Number(page), limit: take, total, totalPages: Math.ceil(total / take) },
  });
}

async function getBySlug(req, res) {
  const item = await prisma.doctor.findUnique({ where: { slug: req.params.slug } });
  if (!item) return error(res, { statusCode: 404, message: 'Doctor not found' });
  return success(res, { message: 'Doctor fetched', data: item });
}

async function create(req, res) {
  const { name, specialist, bio, strNumber, schedule, order } = req.body;
  if (!name || !specialist) return error(res, { statusCode: 400, message: 'Name and specialist are required' });

  const slug = slugify(name, { lower: true, strict: true });
  const data = {
    name, specialist, bio, strNumber, slug,
    schedule: schedule ? JSON.parse(schedule) : undefined,
    order: order ? Number(order) : 0,
  };
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'doctors');
    data.photo = uploaded.url;
    data.photoId = uploaded.publicId;
  }

  const item = await prisma.doctor.create({ data });
  return success(res, { statusCode: 201, message: 'Doctor created', data: item });
}

async function update(req, res) {
  const { id } = req.params;
  const { name, specialist, bio, strNumber, schedule, order, isPublished } = req.body;

  const data = { specialist, bio, strNumber };
  if (name) { data.name = name; data.slug = slugify(name, { lower: true, strict: true }); }
  if (schedule) data.schedule = JSON.parse(schedule);
  if (order !== undefined) data.order = Number(order);
  if (isPublished !== undefined) data.isPublished = isPublished === 'true' || isPublished === true;
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'doctors');
    data.photo = uploaded.url;
    data.photoId = uploaded.publicId;
  }

  const item = await prisma.doctor.update({ where: { id }, data });
  return success(res, { message: 'Doctor updated', data: item });
}

async function remove(req, res) {
  await prisma.doctor.delete({ where: { id: req.params.id } });
  return success(res, { message: 'Doctor deleted' });
}

module.exports = {
  getAll: asyncHandler(getAll),
  getBySlug: asyncHandler(getBySlug),
  create: asyncHandler(create),
  update: asyncHandler(update),
  remove: asyncHandler(remove),
};
