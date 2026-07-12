function success(res, { statusCode = 200, message = 'Success', data = null, meta = null }) {
  return res.status(statusCode).json({ success: true, message, data, meta });
}

function error(res, { statusCode = 500, message = 'Internal Server Error', errors = null }) {
  return res.status(statusCode).json({ success: false, message, errors });
}

module.exports = { success, error };
