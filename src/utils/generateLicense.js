const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

/**
 * Generates a product license key + signed license token.
 * The licenseKey is a short human-readable identifier (stored & checked in DB).
 * The token is a signed JWT embedding license details, used for offline/cheap verification.
 */
function generateLicenseKey() {
  return `LIC-${uuidv4().split('-')[0].toUpperCase()}-${uuidv4().split('-')[1].toUpperCase()}`;
}

function generateLicenseToken({ licenseKey, clientName, domain, expiresAt }) {
  const payload = {
    licenseKey,
    clientName,
    domain: domain || null,
    iss: process.env.LICENSE_ISSUER || 'clinic-app',
  };

  const expiresInSeconds = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);

  return jwt.sign(payload, process.env.LICENSE_SECRET, {
    expiresIn: expiresInSeconds > 0 ? expiresInSeconds : '365d',
  });
}

function verifyLicenseToken(token) {
  return jwt.verify(token, process.env.LICENSE_SECRET);
}

module.exports = { generateLicenseKey, generateLicenseToken, verifyLicenseToken };
