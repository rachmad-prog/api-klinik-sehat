const slugify = require('slugify');
const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

async function getAll(req, res) {
  const { page = 1, limit = 9, search = '', category, publishedOnly } = req.query;
  const take = Number(limit);
  const skip = (Number(page) - 1) * take;

  const where = {
    ...(publishedOnly === 'true' ? { isPublished: true } : {}),
    ...(category ? { category: String(category) } : {}),
    ...(search ? { title: { contains: String(search), mode: 'insensitive' } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.article.findMany({ where, orderBy: { publishedAt: 'desc' }, skip, take }),
    prisma.article.count({ where }),
  ]);

  return success(res, {
    message: 'Articles fetched',
    data: items,
    meta: { page: Number(page), limit: take, total, totalPages: Math.ceil(total / take) },
  });
}

async function getBySlug(req, res) {
  const item = await prisma.article.findUnique({ where: { slug: req.params.slug } });
  if (!item) return error(res, { statusCode: 404, message: 'Article not found' });
  return success(res, { message: 'Article fetched', data: item });
}

async function create(req, res) {
  const { title, excerpt, content, category, author, isPublished } = req.body;
  if (!title || !content) return error(res, { statusCode: 400, message: 'Title and content are required' });

  const slug = slugify(title, { lower: true, strict: true });
  const published = isPublished === 'true' || isPublished === true || isPublished === undefined;
  const data = { title, excerpt, content, category, author, slug, isPublished: published, publishedAt: published ? new Date() : null };
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'articles');
    data.coverImage = uploaded.url;
    data.coverImageId = uploaded.publicId;
  }

  const item = await prisma.article.create({ data });
  return success(res, { statusCode: 201, message: 'Article created', data: item });
}

async function update(req, res) {
  const { id } = req.params;
  const { title, excerpt, content, category, author, isPublished } = req.body;

  const data = { excerpt, content, category, author };
  if (title) { data.title = title; data.slug = slugify(title, { lower: true, strict: true }); }
  if (isPublished !== undefined) {
    const pub = isPublished === 'true' || isPublished === true;
    data.isPublished = pub;
    data.publishedAt = pub ? new Date() : null;
  }
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'articles');
    data.coverImage = uploaded.url;
    data.coverImageId = uploaded.publicId;
  }

  const item = await prisma.article.update({ where: { id }, data });
  return success(res, { message: 'Article updated', data: item });
}

async function remove(req, res) {
  await prisma.article.delete({ where: { id: req.params.id } });
  return success(res, { message: 'Article deleted' });
}

module.exports = {
  getAll: asyncHandler(getAll),
  getBySlug: asyncHandler(getBySlug),
  create: asyncHandler(create),
  update: asyncHandler(update),
  remove: asyncHandler(remove),
};
