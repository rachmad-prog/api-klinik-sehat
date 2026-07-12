const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { sendMail } = require('../config/mailer');

async function create(req, res) {
  const { name, email, phone, subject, message } = req.body;
  if (!name || !email || !message) return error(res, { statusCode: 400, message: 'Name, email and message are required' });

  const item = await prisma.contact.create({ data: { name, email, phone, subject, message } });

  try {
    await sendMail({
      to: process.env.CONTACT_RECEIVER_EMAIL,
      subject: `New contact form submission: ${subject || 'General inquiry'}`,
      html: `<p><b>Name:</b> ${name}</p><p><b>Email:</b> ${email}</p><p><b>Phone:</b> ${phone || '-'}</p><p><b>Message:</b><br/>${message}</p>`,
    });
    await sendMail({
      to: email,
      subject: 'We received your message',
      html: `<p>Hi ${name},</p><p>Thank you for reaching out. Our team will get back to you shortly.</p>`,
    });
  } catch (mailErr) {
    console.error('Email sending failed:', mailErr.message);
  }

  return success(res, { statusCode: 201, message: 'Message sent successfully', data: item });
}

async function getAll(req, res) {
  const { page = 1, limit = 20, status } = req.query;
  const take = Number(limit);
  const skip = (Number(page) - 1) * take;
  const where = status ? { status: String(status) } : {};

  const [items, total] = await Promise.all([
    prisma.contact.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.contact.count({ where }),
  ]);

  return success(res, {
    message: 'Contacts fetched',
    data: items,
    meta: { page: Number(page), limit: take, total, totalPages: Math.ceil(total / take) },
  });
}

async function updateStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  const item = await prisma.contact.update({ where: { id }, data: { status } });
  return success(res, { message: 'Status updated', data: item });
}

async function remove(req, res) {
  await prisma.contact.delete({ where: { id: req.params.id } });
  return success(res, { message: 'Contact deleted' });
}

module.exports = {
  create: asyncHandler(create),
  getAll: asyncHandler(getAll),
  updateStatus: asyncHandler(updateStatus),
  remove: asyncHandler(remove),
};
