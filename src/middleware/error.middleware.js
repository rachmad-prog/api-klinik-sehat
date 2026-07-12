const { error } = require('../utils/apiResponse');

function notFound(req, res, next) {
  error(res, { statusCode: 404, message: `Route not found: ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === 'P2002') {
    return error(res, { statusCode: 409, message: `Duplicate value for field: ${err.meta?.target}` });
  }
  if (err.code === 'P2025') {
    return error(res, { statusCode: 404, message: 'Record not found' });
  }
  if (err.name === 'ZodError') {
    return error(res, { statusCode: 422, message: 'Validation error', errors: err.errors });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return error(res, { statusCode: 401, message: 'Invalid or expired token' });
  }

  const statusCode = err.statusCode || 500;
  return error(res, { statusCode, message: err.message || 'Internal Server Error' });
}

module.exports = { notFound, errorHandler };
