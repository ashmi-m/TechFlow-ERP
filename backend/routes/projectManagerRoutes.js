

const express = require("express");
const bcrypt = require("bcryptjs");

const User = require("../models/User");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All Project Manager routes require Admin authentication
router.use(protect, authorize("admin"));

// GET: Retrieve all Project Managers
router.get("/", async (req, res) => {
  try {
    const managers = await User.find({
      role: "project_manager",
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: managers.length,
      managers,
    });
  } catch (error) {
    console.error("Fetch Project Managers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Project Managers",
    });
  }
});

// POST: Create a Project Manager account
router.post("/", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email already has a login account",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const manager = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "project_manager",
    });

    return res.status(201).json({
      success: true,
      message: "Project Manager created successfully",
      manager: {
        id: manager._id,
        name: manager.name,
        email: manager.email,
        role: manager.role,
        isActive: manager.isActive,
        createdAt: manager.createdAt,
      },
    });
  } catch (error) {
    console.error("Create Project Manager error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create Project Manager",
    });
  }
});

// PUT: Update Project Manager details
router.put("/:id", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const manager = await User.findOne({
      _id: req.params.id,
      role: "project_manager",
    });

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Project Manager not found",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }
      manager.name = name.trim();
    }

    if (email !== undefined) {
      if (!email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Email cannot be empty",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: manager._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already registered",
        });
      }

      manager.email = normalizedEmail;
    }

    if (password !== undefined && password !== "") {
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters",
        });
      }

      manager.password = await bcrypt.hash(password, 12);
    }

    await manager.save();

    return res.status(200).json({
      success: true,
      message: "Project Manager updated successfully",
      manager: {
        id: manager._id,
        name: manager.name,
        email: manager.email,
        role: manager.role,
        isActive: manager.isActive,
      },
    });
  } catch (error) {
    console.error("Update Project Manager error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update Project Manager",
    });
  }
});

// PATCH: Activate or deactivate a Project Manager
router.patch("/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid account status",
      });
    }

    const manager = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "project_manager",
      },
      { isActive },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Project Manager not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Project Manager ${isActive ? "activated" : "deactivated"} successfully`,
      manager,
    });
  } catch (error) {
    console.error("Update Project Manager status error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update account status",
    });
  }
});

module.exports = router;
