// Membungkus async route handler agar setiap error (termasuk promise rejection)
// diteruskan ke Express error middleware lewat next(err), alih-alih menjadi
// "unhandled promise rejection" yang bisa mematikan seluruh proses Node.js.
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
