const express = require("express");
const router = express.Router();

const Activity = require("../models/Activity");
const User = require("../models/User");
const Employee = require("../models/Employee");
const Project = require("../models/Project");

const { protect, authorize } = require("../middleware/authMiddleware");

// GET RECENT ACTIVITIES
router.get(
  "/my-activities",
  protect,
  authorize("employee", "project_manager", "admin"),
  async (req, res) => {
    try {
      let activities;

      // EMPLOYEE ACTIVITIES
      if (req.user.role === "employee") {
        const user = await User.findById(req.user.userId);

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        const employee = await Employee.findOne({
          email: user.email,
        });

        if (!employee) {
          return res.status(404).json({
            success: false,
            message: "Employee not found",
          });
        }

        activities = await Activity.find({
          employee: employee._id,
        })
          .sort({ createdAt: -1 })
          .limit(10);
      }

      // PROJECT MANAGER ACTIVITIES
      else if (req.user.role === "project_manager") {
        // Get projects created by this Project Manager
        const projects = await Project.find({
          projectManager: req.user.userId,
        }).select("teamMembers");

        // Get all employee IDs from those projects
        const employeeIds = [
          ...new Set(
            projects.flatMap((project) =>
              project.teamMembers.map((id) => id.toString())
            )
          ),
        ];

        // Get activities of those employees
        activities = await Activity.find({
          employee: { $in: employeeIds },
        })
          .sort({ createdAt: -1 })
          .limit(10);
      }

      // ADMIN ACTIVITIES
      else if (req.user.role === "admin") {
        activities = await Activity.find()
          .sort({ createdAt: -1 })
          .limit(10);
      }

      res.status(200).json({
        success: true,
        count: activities.length,
        activities,
      });
    } catch (error) {
      console.error("Activity Fetch Error:", error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

module.exports = router;