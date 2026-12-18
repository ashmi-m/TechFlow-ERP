


const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Only logged-in Project Managers can access these settings
router.use(protect, authorize('project_manager'));

// ==========================================
// GET PROJECT MANAGER PROFILE
// ==========================================
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'Project Manager not found',
      });
    }

    res.status(200).json({
      message: 'Profile fetched successfully',
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch profile',
      error: error.message,
    });
  }
});

// ==========================================
// UPDATE PROFILE
// ==========================================
router.put('/profile', async (req, res) => {
  try {
   const {
  name,
  email,
  phone,
  location,
  designation,
  department,
  about,
} = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        message: 'Project Manager not found',
      });
    }

    if (name !== undefined && !name.trim()) {
      return res.status(400).json({
        message: 'Name cannot be empty',
      });
    }

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();

      if (!normalizedEmail) {
        return res.status(400).json({
          message: 'Email cannot be empty',
        });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          message: 'Please enter a valid email address',
        });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          message: 'This email address is already registered',
        });
      }

      user.email = normalizedEmail;
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (location !== undefined) user.location = location.trim();
    if (designation !== undefined) user.designation = designation.trim();
if (department !== undefined) user.department = department.trim();
    if (about !== undefined) user.about = about.trim();

    await user.save();

    const updatedUser = await User.findById(user._id).select('-password');

    res.status(200).json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to update profile',
      error: error.message,
    });
  }
});

// ==========================================
// CHANGE PASSWORD
// ==========================================
router.put('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Current password and new password are required',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'New password must contain at least 8 characters',
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        message: 'Project Manager not found',
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: 'Current password is incorrect',
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.status(200).json({
      message: 'Password changed successfully',
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to change password',
      error: error.message,
    });
  }
});

// ==========================================
// GET PREFERENCES
// ==========================================
router.get('/preferences', async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('preferences');

    if (!user) {
      return res.status(404).json({
        message: 'Project Manager not found',
      });
    }

    res.status(200).json({
      preferences: user.preferences,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch preferences',
      error: error.message,
    });
  }
});

// ==========================================
// UPDATE PREFERENCES
// ==========================================
router.put('/preferences', async (req, res) => {
  try {
    const { appearance, notifications } = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        message: 'Project Manager not found',
      });
    }
user.preferences = user.preferences || {};
user.preferences.notifications = user.preferences.notifications || {};
    if (appearance !== undefined) {
      const allowedThemes = ['light', 'dark', 'system'];

      if (!allowedThemes.includes(appearance)) {
        return res.status(400).json({
          message: 'Invalid appearance setting',
        });
      }

      user.preferences.appearance = appearance;
    }

    if (notifications !== undefined) {
const allowedKeys = [
  'emailNotifications',
  'projectUpdates',
  'taskAssignments',
  'taskDeadlines',
  'teamActivity',
];

      for (const key of Object.keys(notifications)) {
        if (!allowedKeys.includes(key) || typeof notifications[key] !== 'boolean') {
          return res.status(400).json({
            message: `Invalid notification setting: ${key}`,
          });
        }

        user.preferences.notifications[key] = notifications[key];
      }
    }

    await user.save();

    res.status(200).json({
      message: 'Preferences updated successfully',
      preferences: user.preferences,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to update preferences',
      error: error.message,
    });
  }
});

module.exports = router;
