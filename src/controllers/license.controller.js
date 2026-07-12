const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { generateLicenseKey, generateLicenseToken } = require('../utils/generateLicense');

// Only SUPERADMIN should access these endpoints (see routes)

async function issueLicense(req, res) {
  const { clientName, domain, durationDays = 365 } = req.body;
  if (!clientName) return error(res, { statusCode: 400, message: 'clientName is required' });

  const licenseKey = generateLicenseKey();
  const expiresAt = new Date(Date.now() + Number(durationDays) * 24 * 60 * 60 * 1000);
  const token = generateLicenseToken({ licenseKey, clientName, domain, expiresAt });

  const license = await prisma.license.create({
    data: { licenseKey, token, clientName, domain, expiresAt, status: 'ACTIVE' },
  });

  return success(res, { statusCode: 201, message: 'License issued', data: license });
}

async function listLicenses(req, res) {
  const licenses = await prisma.license.findMany({ orderBy: { createdAt: 'desc' } });
  return success(res, { message: 'Licenses fetched', data: licenses });
}

async function revokeLicense(req, res) {
  const { id } = req.params;
  const license = await prisma.license.update({ where: { id }, data: { status: 'SUSPENDED' } });
  return success(res, { message: 'License revoked', data: license });
}

async function verifyLicense(req, res) {
  const { licenseKey } = req.body;
  const license = await prisma.license.findUnique({ where: { licenseKey } });
  if (!license) return error(res, { statusCode: 404, message: 'License not found' });
  if (license.status !== 'ACTIVE') return error(res, { statusCode: 403, message: `License is ${license.status.toLowerCase()}` });
  if (new Date(license.expiresAt) < new Date()) return error(res, { statusCode: 403, message: 'License expired' });
  return success(res, { message: 'License is valid', data: { clientName: license.clientName, expiresAt: license.expiresAt } });
}

module.exports = {
  issueLicense: asyncHandler(issueLicense),
  listLicenses: asyncHandler(listLicenses),
  revokeLicense: asyncHandler(revokeLicense),
  verifyLicense: asyncHandler(verifyLicense),
};
