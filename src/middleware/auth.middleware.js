const jwt = require("jsonwebtoken");
const prisma = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const JWT_EXPIRE = process.env.JWT_EXPIRE || "7d";

/**
 * Middleware untuk authentikasi umum
 * Mendukung User (Owner/Admin) dan Patient
 */
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "Authorization token required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Check if it's a User or Patient
    let user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, role: true, email: true, isActive: true },
    });

    if (!user) {
      user = await prisma.patient.findUnique({
        where: { id: decoded.id },
        select: { id: true, email: true, isActive: true },
      });
      if (user) {
        req.user = { id: user.id, role: "PATIENT", email: user.email };
      }
    } else {
      req.user = user;
      req.admin = user; // For backward compatibility
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "User not found",
      });
    }

    if (!req.user.isActive) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "User account is inactive",
      });
    }

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      message: "Invalid or expired token",
      error: err.message,
    });
  }
};

/**
 * Middleware untuk check specific role
 * Penggunaan: requireRole('OWNER') atau requireRole(['OWNER', 'ADMIN'])
 */
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "Insufficient permissions",
      });
    }

    next();
  };
};

/**
 * Middleware khusus untuk OWNER only
 */
const ownerOnly = (req, res, next) => {
  if (req.user?.role !== "OWNER") {
    return res.status(403).json({
      success: false,
      statusCode: 403,
      message: "This action is only available for OWNER",
    });
  }
  next();
};

/**
 * Middleware untuk check license token validity
 * Gunakan di route yang memerlukan valid license
 */
const checkLicenseToken = async (req, res, next) => {
  try {
    const tokenCode = req.headers["x-license-token"] || req.query.licenseToken;

    if (!tokenCode) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "License token required",
      });
    }

    const token = await prisma.licenseToken.findUnique({
      where: { tokenCode },
      include: {
        license: {
          select: { id: true, status: true },
        },
      },
    });

    if (!token) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "Invalid license token",
      });
    }

    const now = new Date();
    const isExpired = token.expiresAt < now;

    if (isExpired) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "License token has expired",
        data: { expiresAt: token.expiresAt },
      });
    }

    if (!token.isActive || token.license.status !== "ACTIVE") {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "License token is not active",
      });
    }

    // Update usage
    await prisma.licenseToken.update({
      where: { id: token.id },
      data: {
        activationCount: { increment: 1 },
        lastUsedAt: now,
      },
    });

    // Attach license info ke request
    req.licenseToken = {
      tokenCode: token.tokenCode,
      licenseId: token.licenseId,
      expiresAt: token.expiresAt,
      daysRemaining: Math.ceil((token.expiresAt - now) / (1000 * 60 * 60 * 24)),
    };

    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      statusCode: 500,
      message: "License token validation failed",
      error: err.message,
    });
  }
};

/**
 * Middleware untuk validasi license sebelum akses halaman depan
 * Jika license token tidak valid atau expired, akses ditolak
 */
const requireValidLicense = async (req, res, next) => {
  try {
    const tokenCode = req.headers["x-license-token"] || req.query.licenseToken;

    if (!tokenCode) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "License token required to access this page",
      });
    }

    const token = await prisma.licenseToken.findUnique({
      where: { tokenCode },
      include: {
        license: {
          select: { id: true, status: true },
        },
      },
    });

    if (!token) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "Invalid license token",
      });
    }

    const now = new Date();

    if (token.expiresAt < now) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "Your license has expired",
        data: {
          expiredAt: token.expiresAt,
        },
      });
    }

    if (!token.isActive || token.license.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "Your license is not active",
      });
    }

    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      statusCode: 500,
      message: "License validation error",
    });
  }
};

// Alias: banyak file routes memakai nama `protect` dan `authorize(...)`
// (dengan beberapa role sebagai argumen terpisah, bukan array tunggal).
const protect = authMiddleware;
const authorize = (...roles) => requireRole(roles);

module.exports = {
  authMiddleware,
  requireRole,
  ownerOnly,
  checkLicenseToken,
  requireValidLicense,
  protect,
  authorize,
};
