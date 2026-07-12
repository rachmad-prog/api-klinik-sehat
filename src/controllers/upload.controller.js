const asyncHandler = require('../utils/asyncHandler');
const { success, error } = require('../utils/apiResponse');
const { cloudinary, uploadBufferToCloudinary } = require('../config/cloudinary');

async function uploadSingle(req, res) {
  if (!req.file) return error(res, { statusCode: 400, message: 'No file uploaded' });
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'misc');
  return success(res, {
    statusCode: 201,
    message: 'File uploaded',
    data: { url: uploaded.url, publicId: uploaded.publicId },
  });
}

async function deleteFile(req, res) {
  const { publicId } = req.body;
  if (!publicId) return error(res, { statusCode: 400, message: 'publicId is required' });
  await cloudinary.uploader.destroy(publicId);
  return success(res, { message: 'File deleted' });
}

module.exports = {
  uploadSingle: asyncHandler(uploadSingle),
  deleteFile: asyncHandler(deleteFile),
};
