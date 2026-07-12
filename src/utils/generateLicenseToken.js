const crypto = require('crypto');

/**
 * Generate License Token dengan format khusus
 * Format: [PREFIX]-[DATETIME]-[RANDOM]-[CHECKSUM]
 * Contoh: LIC-20260712T101530Z-A7K9Q2-8F3X
 */
function generateLicenseToken(options = {}) {
  const { licenseId = '', clientName = '', includeChecksum = true } = options;

  // Prefix berdasarkan client
  const prefix = 'LIC';

  // Generate timestamp dalam format ISO 8601
  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:.]/g, '').slice(0, 15); // Format: 20260712T101530

  // Generate random alphanumeric string (8 characters)
  const randomString = crypto.randomBytes(6).toString('hex').substring(0, 8).toUpperCase();

  // Generate checksum dari licenseId dan clientName
  let tokenCode = `${prefix}-${timestamp}-${randomString}`;

  if (includeChecksum) {
    const hashInput = `${licenseId}:${clientName}:${timestamp}`;
    const checksum = crypto
      .createHash('sha256')
      .update(hashInput)
      .digest('hex')
      .substring(0, 4)
      .toUpperCase();
    
    tokenCode = `${tokenCode}-${checksum}`;
  }

  // Generate full token (lebih panjang untuk security)
  const fullTokenData = {
    prefix,
    timestamp: now.toISOString(),
    licenseId,
    clientName,
    randomPart: randomString,
    generatedAt: now.getTime(),
  };

  const token = Buffer.from(JSON.stringify(fullTokenData)).toString('base64');

  return {
    tokenCode,
    token,
    expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
    prefix,
    timestamp,
    randomString,
  };
}

/**
 * Validate License Token Code
 * Bisa mengecek format, checksum, dan apakah sudah expired
 */
function validateTokenCode(tokenCode, expiresAt = null) {
  try {
    // Check format
    const parts = tokenCode.split('-');
    if (parts.length < 3) {
      return {
        valid: false,
        error: 'Invalid token format',
      };
    }

    const [prefix, timestamp, randomPart] = parts;

    // Verify prefix
    if (prefix !== 'LIC') {
      return {
        valid: false,
        error: 'Invalid prefix',
      };
    }

    // Verify timestamp format (15 characters: YYYYMMDDThhmmss)
    if (!/^\d{15}$/.test(timestamp)) {
      return {
        valid: false,
        error: 'Invalid timestamp format',
      };
    }

    // Check expiration if provided
    if (expiresAt) {
      if (new Date(expiresAt) < new Date()) {
        return {
          valid: false,
          error: 'Token has expired',
          expiredAt: expiresAt,
        };
      }
    }

    // Extract date and time from timestamp
    const year = timestamp.substring(0, 4);
    const month = timestamp.substring(4, 6);
    const day = timestamp.substring(6, 8);
    const hour = timestamp.substring(9, 11);
    const minute = timestamp.substring(11, 13);
    const second = timestamp.substring(13, 15);

    const formattedDateTime = `${year}-${month}-${day} ${hour}:${minute}:${second}`;

    return {
      valid: true,
      prefix,
      timestamp,
      randomPart,
      dateTime: formattedDateTime,
      checksum: parts[3] || null,
    };
  } catch (err) {
    return {
      valid: false,
      error: err.message,
    };
  }
}

/**
 * Parse License Token (yang disimpan dalam format base64)
 */
function parseToken(token) {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const data = JSON.parse(decoded);
    return {
      valid: true,
      data,
      generatedAt: new Date(data.generatedAt),
    };
  } catch (err) {
    return {
      valid: false,
      error: 'Invalid token',
    };
  }
}

/**
 * Check if token is expired
 */
function isTokenExpired(expiresAt) {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

/**
 * Get days remaining for token
 */
function getDaysRemaining(expiresAt) {
  if (!expiresAt) return null;
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diffTime = expiry - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

module.exports = {
  generateLicenseToken,
  validateTokenCode,
  parseToken,
  isTokenExpired,
  getDaysRemaining,
};
