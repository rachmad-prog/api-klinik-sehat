const asyncHandler = require('../utils/asyncHandler');
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/generateToken');

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return error(res, { statusCode: 400, message: 'Email and password are required' });

  const admin = await prisma.user.findUnique({ where: { email } });
  if (!admin || !admin.isActive) return error(res, { statusCode: 401, message: 'Invalid credentials' });

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) return error(res, { statusCode: 401, message: 'Invalid credentials' });

  await prisma.user.update({ where: { id: admin.id }, data: { lastLogin: new Date() } });

  const payload = { id: admin.id, role: admin.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return success(res, {
    message: 'Login successful',
    data: {
      accessToken,
      refreshToken,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    },
  });
}

async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return error(res, { statusCode: 400, message: 'Refresh token required' });

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const accessToken = generateAccessToken({ id: decoded.id, role: decoded.role });
    return success(res, { message: 'Token refreshed', data: { accessToken } });
  } catch (err) {
    return error(res, { statusCode: 401, message: 'Invalid or expired refresh token' });
  }
}

async function me(req, res) {
  const admin = await prisma.user.findUnique({
    where: { id: req.admin.id },
    select: { id: true, name: true, email: true, role: true, avatar: true, lastLogin: true },
  });
  return success(res, { message: 'Current admin', data: admin });
}

async function changePassword(req, res) {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) return error(res, { statusCode: 400, message: 'Both passwords are required' });

  const admin = await prisma.user.findUnique({ where: { id: req.admin.id } });
  const isMatch = await bcrypt.compare(oldPassword, admin.password);
  if (!isMatch) return error(res, { statusCode: 401, message: 'Old password is incorrect' });

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: admin.id }, data: { password: hashed } });

  return success(res, { message: 'Password updated successfully' });
}

module.exports = {
  login: asyncHandler(login),
  refresh: asyncHandler(refresh),
  me: asyncHandler(me),
  changePassword: asyncHandler(changePassword),
};
