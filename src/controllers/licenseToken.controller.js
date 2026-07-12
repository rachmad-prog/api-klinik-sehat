const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');
const { generateLicenseToken } = require('../utils/generateLicenseToken');

// Generate new License Token
async function generateToken(req, res) {
  try {
    const { licenseId, expirationDays = 30, clientName } = req.body;
    const userId = req.admin?.id || req.user?.id;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Verify user is OWNER
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'OWNER') {
      return error(res, { statusCode: 403, message: 'Only OWNER can generate license tokens' });
    }

    if (!licenseId) {
      return error(res, { statusCode: 400, message: 'License ID is required' });
    }

    // Check if license exists
    const license = await prisma.license.findUnique({
      where: { id: licenseId },
    });

    if (!license) {
      return error(res, { statusCode: 404, message: 'License not found' });
    }

    // Generate token code
    const { tokenCode, token } = generateLicenseToken({
      licenseId,
      clientName: clientName || license.clientName,
    });

    // Calculate expiration date
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    // Create token record
    const licenseToken = await prisma.licenseToken.create({
      data: {
        licenseId,
        token,
        tokenCode,
        expiresAt,
        createdBy: userId,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
      select: {
        id: true,
        tokenCode: true,
        token: true,
        expiresAt: true,
        isActive: true,
        issuedAt: true,
      },
    });

    return success(res, {
      message: 'License token generated successfully',
      data: {
        ...licenseToken,
        expiresIn: `${expirationDays} days`,
      },
    });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Get all License Tokens (for admin dashboard)
async function getAllTokens(req, res) {
  try {
    const userId = req.admin?.id || req.user?.id;
    const { licenseId, status = 'all' } = req.query;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Verify user is OWNER
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'OWNER') {
      return error(res, { statusCode: 403, message: 'Only OWNER can view license tokens' });
    }

    let where = {};
    if (licenseId) {
      where.licenseId = licenseId;
    }

    const now = new Date();
    const tokens = await prisma.licenseToken.findMany({
      where,
      select: {
        id: true,
        licenseId: true,
        tokenCode: true,
        expiresAt: true,
        isActive: true,
        issuedAt: true,
        activationCount: true,
        lastUsedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Map tokens with calculated status
    const mappedTokens = tokens.map(token => ({
      ...token,
      isExpired: token.expiresAt < now,
      daysRemaining: Math.ceil((token.expiresAt - now) / (1000 * 60 * 60 * 24)),
      status: !token.isActive ? 'SUSPENDED' : token.expiresAt < now ? 'EXPIRED' : 'ACTIVE',
    }));

    // Filter by status if requested
    let filtered = mappedTokens;
    if (status !== 'all') {
      filtered = mappedTokens.filter(t => t.status === status.toUpperCase());
    }

    return success(res, {
      message: 'License tokens retrieved',
      data: filtered,
      total: filtered.length,
    });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Get single License Token detail
async function getTokenDetail(req, res) {
  try {
    const userId = req.admin?.id || req.user?.id;
    const { tokenId } = req.params;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Verify user is OWNER
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'OWNER') {
      return error(res, { statusCode: 403, message: 'Only OWNER can view license tokens' });
    }

    const token = await prisma.licenseToken.findUnique({
      where: { id: tokenId },
      select: {
        id: true,
        licenseId: true,
        tokenCode: true,
        token: true,
        expiresAt: true,
        issuedAt: true,
        isActive: true,
        activationCount: true,
        lastUsedAt: true,
        ipAddress: true,
        userAgent: true,
      },
    });

    if (!token) {
      return error(res, { statusCode: 404, message: 'Token not found' });
    }

    const now = new Date();
    const tokenDetail = {
      ...token,
      isExpired: token.expiresAt < now,
      daysRemaining: Math.ceil((token.expiresAt - now) / (1000 * 60 * 60 * 24)),
      status: !token.isActive ? 'SUSPENDED' : token.expiresAt < now ? 'EXPIRED' : 'ACTIVE',
    };

    return success(res, { message: 'Token detail retrieved', data: tokenDetail });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Verify License Token (from frontend/external)
async function verifyToken(req, res) {
  try {
    const { tokenCode } = req.body;

    if (!tokenCode) {
      return error(res, { statusCode: 400, message: 'Token code is required' });
    }

    const token = await prisma.licenseToken.findUnique({
      where: { tokenCode },
      include: {
        license: {
          select: {
            id: true,
            licenseKey: true,
            clientName: true,
            domain: true,
            status: true,
          },
        },
      },
    });

    if (!token) {
      return error(res, { statusCode: 404, message: 'Invalid token code' });
    }

    const now = new Date();
    const isExpired = token.expiresAt < now;
    const isValid = token.isActive && !isExpired && token.license.status === 'ACTIVE';

    if (!isValid) {
      return error(res, {
        statusCode: 401,
        message: isExpired ? 'Token has expired' : 'Token is not active',
        data: {
          tokenStatus: !token.isActive ? 'SUSPENDED' : 'EXPIRED',
          expiresAt: token.expiresAt,
        },
      });
    }

    // Update activation count and last used
    await prisma.licenseToken.update({
      where: { id: token.id },
      data: {
        activationCount: { increment: 1 },
        lastUsedAt: now,
      },
    });

    return success(res, {
      message: 'Token verified successfully',
      data: {
        valid: true,
        tokenCode: token.tokenCode,
        expiresAt: token.expiresAt,
        daysRemaining: Math.ceil((token.expiresAt - now) / (1000 * 60 * 60 * 24)),
        license: token.license,
      },
    });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Suspend/Deactivate License Token
async function suspendToken(req, res) {
  try {
    const userId = req.admin?.id || req.user?.id;
    const { tokenId } = req.params;
    const { reason } = req.body;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Verify user is OWNER
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'OWNER') {
      return error(res, { statusCode: 403, message: 'Only OWNER can suspend tokens' });
    }

    const token = await prisma.licenseToken.update({
      where: { id: tokenId },
      data: { isActive: false },
      select: {
        id: true,
        tokenCode: true,
        isActive: true,
      },
    });

    return success(res, { message: 'Token suspended successfully', data: token });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Extend License Token expiration
async function extendToken(req, res) {
  try {
    const userId = req.admin?.id || req.user?.id;
    const { tokenId } = req.params;
    const { additionalDays = 30 } = req.body;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Verify user is OWNER
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'OWNER') {
      return error(res, { statusCode: 403, message: 'Only OWNER can extend tokens' });
    }

    const token = await prisma.licenseToken.findUnique({
      where: { id: tokenId },
    });

    if (!token) {
      return error(res, { statusCode: 404, message: 'Token not found' });
    }

    const newExpiresAt = new Date(token.expiresAt);
    newExpiresAt.setDate(newExpiresAt.getDate() + additionalDays);

    const updatedToken = await prisma.licenseToken.update({
      where: { id: tokenId },
      data: { expiresAt: newExpiresAt },
      select: {
        id: true,
        tokenCode: true,
        expiresAt: true,
      },
    });

    return success(res, {
      message: `Token extended by ${additionalDays} days`,
      data: updatedToken,
    });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

module.exports = {
  generateToken,
  getAllTokens,
  getTokenDetail,
  verifyToken,
  suspendToken,
  extendToken,
};
