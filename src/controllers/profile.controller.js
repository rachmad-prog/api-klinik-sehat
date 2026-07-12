const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { success, error } = require('../utils/apiResponse');

// Get Profile
async function getProfile(req, res) {
  try {
    const userId = req.user?.id || req.admin?.id;
    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    let profile;
    
    // Check if user is from User table (Admin/Owner) or Patient table
    if (req.user?.role === 'PATIENT') {
      profile = await prisma.patient.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          gender: true,
          address: true,
          city: true,
          province: true,
          zipCode: true,
          photo: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } else {
      profile = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatar: true,
          lastLogin: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    if (!profile) {
      return error(res, { statusCode: 404, message: 'Profile not found' });
    }

    return success(res, { message: 'Profile retrieved', data: profile });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Update Profile
async function updateProfile(req, res) {
  try {
    const userId = req.user?.id || req.admin?.id;
    const { name, phone, dateOfBirth, gender, address, city, province, zipCode } = req.body;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    // Prepare update data
    const updateData = { name };
    
    if (req.user?.role === 'PATIENT') {
      Object.assign(updateData, {
        phone: phone || undefined,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender: gender || undefined,
        address: address || undefined,
        city: city || undefined,
        province: province || undefined,
        zipCode: zipCode || undefined,
      });

      const profile = await prisma.patient.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          gender: true,
          address: true,
          city: true,
          province: true,
          zipCode: true,
          photo: true,
        },
      });

      return success(res, { message: 'Patient profile updated', data: profile });
    } else {
      const profile = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatar: true,
        },
      });

      return success(res, { message: 'User profile updated', data: profile });
    }
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Change Password
async function changePassword(req, res) {
  try {
    const userId = req.user?.id || req.admin?.id;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!userId) {
      return error(res, { statusCode: 401, message: 'Unauthorized' });
    }

    if (!oldPassword || !newPassword || !confirmPassword) {
      return error(res, { statusCode: 400, message: 'All password fields are required' });
    }

    if (newPassword !== confirmPassword) {
      return error(res, { statusCode: 400, message: 'New passwords do not match' });
    }

    if (newPassword.length < 6) {
      return error(res, { statusCode: 400, message: 'Password must be at least 6 characters' });
    }

    let user;
    if (req.user?.role === 'PATIENT') {
      user = await prisma.patient.findUnique({ where: { id: userId } });
    } else {
      user = await prisma.user.findUnique({ where: { id: userId } });
    }

    if (!user) {
      return error(res, { statusCode: 404, message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return error(res, { statusCode: 401, message: 'Old password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    if (req.user?.role === 'PATIENT') {
      await prisma.patient.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });
    }

    return success(res, { message: 'Password updated successfully' });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

// Update Email
async function updateEmail(req, res) {
  try {
    const userId = req.user?.id || req.admin?.id;
    const { newEmail, password } = req.body;

    if (!userId || !newEmail || !password) {
      return error(res, { statusCode: 400, message: 'Email and password are required' });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: newEmail },
    });

    const existingPatient = await prisma.patient.findUnique({
      where: { email: newEmail },
    });

    if (existingUser || existingPatient) {
      return error(res, { statusCode: 400, message: 'Email already in use' });
    }

    let user;
    if (req.user?.role === 'PATIENT') {
      user = await prisma.patient.findUnique({ where: { id: userId } });
    } else {
      user = await prisma.user.findUnique({ where: { id: userId } });
    }

    if (!user) {
      return error(res, { statusCode: 404, message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return error(res, { statusCode: 401, message: 'Password is incorrect' });
    }

    if (req.user?.role === 'PATIENT') {
      await prisma.patient.update({
        where: { id: userId },
        data: { email: newEmail },
      });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: { email: newEmail },
      });
    }

    return success(res, { message: 'Email updated successfully', data: { newEmail } });
  } catch (err) {
    return error(res, { statusCode: 500, message: err.message });
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  updateEmail,
};
