const prisma = require('../config/db');
const { verifyLicenseToken } = require('../utils/generateLicense');
const { error } = require('../utils/apiResponse');

/**
 * Validates a product license via `x-license-key` header.
 * Use this to protect the whole API in a distributed/self-hosted deployment.
 */
async function checkLicense(req, res, next) {
  try {
    const licenseKey = req.headers['x-license-key'];
    if (!licenseKey) {
      return error(res, { statusCode: 401, message: 'Missing license key' });
    }

    const license = await prisma.license.findUnique({ where: { licenseKey } });
    if (!license || license.status !== 'ACTIVE') {
      return error(res, { statusCode: 403, message: 'License invalid or inactive' });
    }

    if (new Date(license.expiresAt) < new Date()) {
      return error(res, { statusCode: 403, message: 'License expired' });
    }

    // Verify signed token integrity (throws if tampered/expired)
    verifyLicenseToken(license.token);

    req.license = license;
    return next();
  } catch (err) {
    return error(res, { statusCode: 403, message: 'License verification failed' });
  }
}

module.exports = { checkLicense };
