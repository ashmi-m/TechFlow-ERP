
const express = require("express");
const mongoose = require("mongoose");

const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");
const Employee = require("../models/Employee");
const TaskResource = require("../models/TaskResource");
const TaskSubmission = require("../models/TaskSubmission");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All collaboration routes require authentication
router.use(protect);

// ==========================================
// POST: Project Manager shares a task resource
// ==========================================
router.post(
  "/resources",
  authorize("project_manager"),
  async (req, res) => {
    try {
      const {
        taskId,
        projectId,
        title,
        description,
        resourceType,
        url,
      } = req.body;

      // Validate required fields
      if (
        !taskId ||
        !projectId ||
        !title?.trim() ||
        !resourceType ||
        !url?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required fields",
        });
      }

      // Validate MongoDB IDs
      if (
        !mongoose.Types.ObjectId.isValid(taskId) ||
        !mongoose.Types.ObjectId.isValid(projectId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid task or project ID",
        });
      }

      // Allow only supported link types for now
      const allowedTypes = ["Figma Link", "Reference Link"];

      if (!allowedTypes.includes(resourceType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource type",
        });
      }

      // Validate URL
      let parsedUrl;

      try {
        parsedUrl = new URL(url.trim());
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid URL",
        });
      }

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return res.status(400).json({
          success: false,
          message: "Only HTTP and HTTPS links are allowed",
        });
      }

      // Find project
      const project = await Project.findById(projectId);

      if (!project) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }

      // Verify project belongs to logged-in PM
      if (
        !project.projectManager ||
        project.projectManager.toString() !== req.user.userId
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to share resources for this project",
        });
      }

      // Find task
      const task = await Task.findById(taskId);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      // Verify task belongs to selected project
      if (task.project.toString() !== projectId) {
        return res.status(400).json({
          success: false,
          message: "This task does not belong to the selected project",
        });
      }

      // Save resource
      const resource = await TaskResource.create({
        task: task._id,
        project: project._id,
        sharedBy: req.user.userId,
        title: title.trim(),
        description: description?.trim() || "",
        resourceType,
        url: parsedUrl.toString(),
      });

      return res.status(201).json({
        success: true,
        message: "Task resource shared successfully",
        resource,
      });
    } catch (error) {
      console.error("Share task resource error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to share task resource",
      });
    }
  }
);

// ==========================================
// GET: Employee views resources for assigned task
// ==========================================
router.get(
  "/my-resources/:taskId",
  authorize("employee"),
  async (req, res) => {
    try {
      const { taskId } = req.params;

      // Validate task ID
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID",
        });
      }

      // Find logged-in user account
      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User account not found",
        });
      }

      // Find employee profile using account email
      const employee = await Employee.findOne({
        email: user.email,
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee profile not found",
        });
      }

      // Verify task is assigned to this employee
      const task = await Task.findOne({
        _id: taskId,
        assignedTo: employee._id,
      });

      if (!task) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to view these resources",
        });
      }

      // Fetch resources for this task
     const resources = await TaskResource.find({
  task: task._id,
  project: task.project,
}).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: resources.length,
        resources,
      });
    } catch (error) {
      console.error("Fetch task resources error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch task resources",
      });
    }
  }
);


// ==========================================
// POST: Employee submits completed task work
// ==========================================
router.post(
  "/submit/:taskId",
  authorize("employee"),
  async (req, res) => {
    try {
      const { taskId } = req.params;
      const { description, externalLink } = req.body;

      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID",
        });
      }

      if (!description?.trim() && !externalLink?.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide a description or work link",
        });
      }

      let parsedUrl = "";

      if (externalLink?.trim()) {
        try {
          const url = new URL(externalLink.trim());

          if (!["http:", "https:"].includes(url.protocol)) {
            return res.status(400).json({
              success: false,
              message: "Only HTTP and HTTPS links are allowed",
            });
          }

          parsedUrl = url.toString();
        } catch {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid work link",
          });
        }
      }

      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User account not found",
        });
      }

      const employee = await Employee.findOne({
        email: user.email,
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee profile not found",
        });
      }

      const task = await Task.findOne({
        _id: taskId,
        assignedTo: employee._id,
      });

      if (!task) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to submit work for this task",
        });
      }

      const submission = await TaskSubmission.create({
        task: task._id,
        project: task.project,
        employee: employee._id,
        description: description?.trim() || "",
        externalLink: parsedUrl,
      });

      return res.status(201).json({
        success: true,
        message: "Task work submitted successfully",
        submission,
      });
    } catch (error) {
      console.error("Submit task work error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to submit task work",
      });
    }
  }
);

// ==========================================
// GET: Project Manager views task submissions
// ==========================================
router.get(
  "/project-submissions/:taskId",
  authorize("project_manager"),
  async (req, res) => {
    try {
      const { taskId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID",
        });
      }

      // Find task
      const task = await Task.findById(taskId);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      // Find project and verify PM ownership
      const project = await Project.findOne({
        _id: task.project,
        projectManager: req.user.userId,
      });

      if (!project) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to view these submissions",
        });
      }

      // Fetch employee submissions
      const submissions = await TaskSubmission.find({
        task: task._id,
      })
        .populate("employee", "name email designation")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        count: submissions.length,
        submissions,
      });
    } catch (error) {
      console.error("Fetch task submissions error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch task submissions",
      });
    }
  }
);


 // ==========================================
 // PUT: Project Manager reviews employee submission
 // ==========================================
router.put(
  "/review/:submissionId",
  authorize("project_manager"),
  async (req, res) => {
    try {
      const { submissionId } = req.params;
      const { reviewStatus, reviewComment } = req.body;

      // Validate submission ID
      if (!mongoose.Types.ObjectId.isValid(submissionId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid submission ID",
        });
      }

      // Validate review status
      const allowedStatuses = ["Approved", "Changes Requested"];

      if (!allowedStatuses.includes(reviewStatus)) {
        return res.status(400).json({
          success: false,
          message: "Review status must be Approved or Changes Requested",
        });
      }

      // Find submission
      const submission = await TaskSubmission.findById(submissionId);

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found",
        });
      }

      // Verify the task's project belongs to this PM
      const project = await Project.findOne({
        _id: submission.project,
        projectManager: req.user.userId,
      });

      if (!project) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to review this submission",
        });
      }

      // Require a comment when requesting changes
      if (
        reviewStatus === "Changes Requested" &&
        !reviewComment?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide feedback when requesting changes",
        });
      }

      // Update review details
      submission.reviewStatus = reviewStatus;
      submission.reviewComment = reviewComment?.trim() || "";
      submission.reviewedBy = req.user.userId;
      submission.reviewedAt = new Date();

      await submission.save();

      return res.status(200).json({
        success: true,
        message: `Submission ${reviewStatus.toLowerCase()} successfully`,
        submission,
      });
    } catch (error) {
      console.error("Review submission error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to review submission",
      });
    }
  }
);


 // ==========================================
 // GET: Employee views their own submissions
 // ==========================================
router.get(
  "/my-submissions",
  authorize("employee"),
  async (req, res) => {
    try {
      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User account not found",
        });
      }

      const employee = await Employee.findOne({
        email: user.email,
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee profile not found",
        });
      }

      const submissions = await TaskSubmission.find({
        employee: employee._id,
      })
        .populate("task", "taskName status dueDate")
        .populate("project", "projectName projectCode")
        .populate("reviewedBy", "name email")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        count: submissions.length,
        submissions,
      });
    } catch (error) {
      console.error("Get my submissions error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch your submissions",
      });
    }
  }
);


// ==========================================
// GET: Project Manager views resources for a task
// ==========================================
router.get(
  "/resources/:taskId",
  authorize("project_manager"),
  async (req, res) => {
    try {
      const { taskId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID",
        });
      }

      const task = await Task.findById(taskId);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      // Verify that the logged-in PM owns this task's project
      const project = await Project.findOne({
        _id: task.project,
        projectManager: req.user.userId,
      });

      if (!project) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to view these resources",
        });
      }

      const resources = await TaskResource.find({
        task: task._id,
        project: project._id,
      })
        .populate("sharedBy", "name email")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        count: resources.length,
        resources,
      });
    } catch (error) {
      console.error("Fetch PM task resources error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch task resources",
      });
    }
  }
);


module.exports = router;
