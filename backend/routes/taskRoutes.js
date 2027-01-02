
const express = require("express");
const router = express.Router();
console.log("TASK ROUTES FILE LOADED");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");
const Employee = require("../models/Employee");
const Activity = require("../models/Activity");
const Notification = require("../models/Notification");
const { protect, authorize } = require("../middleware/authMiddleware");

// GET all tasks
router.get(
  "/",
  protect,
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      

      let filter = {};

if (req.user.role === "project_manager") {
  const projects = await Project.find({
    projectManager: req.user.userId,
  }).select("_id");

  const projectIds = projects.map((project) => project._id);

  filter = {
    project: { $in: projectIds },
  };
}

const tasks = await Task.find(filter)
  .populate("project", "projectName projectCode")
  .populate("assignedTo", "name email designation")
  .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        tasks,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// CREATE a task


// GET Project Manager Dashboard Team Performance
router.get("/dashboard/test", (req, res) => {
  res.json({
    success: true,
    message: "Dashboard route is working"
  });
});

router.get(
  "/dashboard/team-performance",
  protect,
  authorize("project_manager"),
  async (req, res) => {
    try {
      // 1. Find projects belonging to logged-in Project Manager
      const projects = await Project.find({
        projectManager: req.user.userId,
      }).select("_id teamMembers");

      const projectIds = projects.map((project) => project._id);

      // 2. Collect team members from those projects
      const employeeIds = [
        ...new Set(
          projects.flatMap((project) =>
            project.teamMembers.map((member) => member.toString())
          )
        ),
      ];

      // 3. Get employee details
      const employees = await Employee.find({
        _id: { $in: employeeIds },
      });

      // 4. Get tasks belonging to those projects
      const tasks = await Task.find({
        project: { $in: projectIds },
      });

      // 5. Calculate individual employee performance
      const teamPerformance = employees.map((employee) => {
        const employeeTasks = tasks.filter(
  (task) =>
    task.assignedTo &&
    task.assignedTo.toString() === employee._id.toString()
);

        const assigned = employeeTasks.length;

        const completed = employeeTasks.filter(
          (task) => task.status === "Completed"
        ).length;

        const pending = assigned - completed;

        const progress =
          assigned > 0
            ? Math.round((completed / assigned) * 100)
            : 0;

        return {
          _id: employee._id,
          name: employee.name,
          email: employee.email,
          designation: employee.designation,
          employeeId: employee.employeeId,
          assigned,
          completed,
          pending,
          progress,
        };
      });

      // 6. Calculate overall task statistics
      const total = tasks.length;

      const todo = tasks.filter(
        (task) => task.status === "To Do"
      ).length;

      const inProgress = tasks.filter(
        (task) => task.status === "In Progress"
      ).length;

      const completed = tasks.filter(
        (task) => task.status === "Completed"
      ).length;

      const overdue = tasks.filter(
        (task) =>
          task.status !== "Completed" &&
          new Date(task.dueDate) < new Date()
      ).length;

      res.status(200).json({
        success: true,
        teamPerformance,
        taskStats: {
          total,
          todo,
          inProgress,
          completed,
          overdue,
        },
      });
    } catch (error) {
      console.error("Dashboard Team Performance Error:", error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

router.get(
  "/my-tasks",
  protect,
  authorize("employee"),
  async (req, res) => {
    try {
      // Find logged-in user
      const user = await User.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Find employee using email
      const employee = await Employee.findOne({
        email: user.email,
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee record not found",
        });
      }

      // Get tasks assigned to this employee
      const tasks = await Task.find({
        assignedTo: employee._id,
      })
        .populate("project", "projectName projectCode")
        .populate("assignedTo", "name email designation")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        employee,
        totalTasks: tasks.length,
        tasks,
      });
    } catch (error) {
      console.error("Employee Tasks Error:", error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);
// EMPLOYEE UPDATE OWN TASK STATUS
router.put(
  "/my-tasks/:id/status",
  protect,
  authorize("employee"),
  async (req, res) => {
    try {
      const { status } = req.body;

      const allowedStatuses = [
        "To Do",
        "In Progress",
        "Completed",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }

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
const existingTask = await Task.findOne({
  _id: req.params.id,
  assignedTo: employee._id,
});

if (!existingTask) {
  return res.status(404).json({
    success: false,
    message: "Task not found or not assigned to you",
  });
}


const project = await Project.findById(existingTask.project);

if (!project) {
  return res.status(404).json({
    success: false,
    message: "Project not found",
  });
}

const projectManagerId = project.projectManager;

const previousStatus = existingTask.status;

const task = await Task.findByIdAndUpdate(
  existingTask._id,
  { status },
  {
    new: true,
    runValidators: true,
  }
);


if (previousStatus !== status) {
 await Activity.create({
  employee: employee._id,
  title: `${employee.name} updated the status of "${task.taskName}" to ${status}.`,
  type: status === "Completed" ? "success" : "info",
});

  try {
    await Notification.create({
      recipient: user._id,
      sender: user._id,
      type: status === "Completed" ? "task_completed" : "task_updated",
      title: status === "Completed" ? "Task Completed" : "Task Updated",
      message:
        status === "Completed"
          ? `You completed the task: ${task.taskName}`
          : `Your task "${task.taskName}" status was changed to ${status}.`,
      link: "/employee/tasks",
    });

    console.log("Task status notification created!");
    await Notification.create({
  recipient: projectManagerId,
  sender: user._id,
  type: status === "Completed" ? "task_completed" : "task_updated",
  title:
    status === "Completed"
      ? "Employee Completed a Task"
      : "Employee Updated a Task",
  message:
    `${employee.name} updated the task "${task.taskName}" to ${status}.`,
  link: "/project-manager/tasks",
});

console.log("Project Manager notification created!");
  } catch (notificationError) {
    console.error("Task status notification error:", notificationError.message);
  }
}



     
      res.status(200).json({
        success: true,
        message: "Task status updated successfully",
        task,
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

router.post(
  "/",
  protect,
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      const {
        taskName,
        project,
        description,
        assignedTo,
        priority,
        dueDate,
        status,
        estimatedHours,
      } = req.body;

      // Create task
      const task = await Task.create({
        taskName,
        project,
        description,
        assignedTo,
        priority,
        dueDate,
        status,
        estimatedHours,
      });
// CREATE ACTIVITY FOR ADMIN / PROJECT MANAGER
await Activity.create({
  user: req.user.userId,
  title: `You created a new task "${task.taskName}".`,
  type: "success",
});
      // Create notification for assigned employee
      if (assignedTo) {
        try {
          const employee = await Employee.findById(assignedTo);

          if (employee) {
            const employeeUser = await User.findOne({
              email: employee.email,
            });

            if (employeeUser) {
              await Notification.create({
                recipient: employeeUser._id,
                sender: req.user.userId,
                type: "task_assigned",
                title: "New Task Assigned",
                message: `You have been assigned a new task: ${taskName}`,
                link: "/employee/tasks",
              });

              console.log("Task notification created!");
            }
          }
        } catch (notificationError) {
          console.error(
            "Notification Error:",
            notificationError.message
          );
        }
      }

      res.status(201).json({
        success: true,
        message: "Task created successfully",
        task,
      });
    } catch (error) {
      console.error("Create Task Error:", error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);
// UPDATE a task
router.put(
  "/:id",
  protect,
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      const task = await Task.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      );

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }

      // CREATE ACTIVITY WHEN ADMIN / PROJECT MANAGER UPDATES TASK
      await Activity.create({
        user: req.user.userId,
        title: `You updated the task "${task.taskName}".`,
        type: "info",
      });

      res.status(200).json({
        success: true,
        message: "Task updated successfully",
        task,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// DELETE a task
router.delete(
  "/:id",
  protect,
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      const task = await Task.findByIdAndDelete(req.params.id);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found",
        });
      }
      // CREATE ACTIVITY WHEN ADMIN / PROJECT MANAGER DELETES TASK
await Activity.create({
  user: req.user.userId,
  title: `You deleted the task "${task.taskName}".`,
  type: "warning",
});

      res.status(200).json({
        success: true,
        message: "Task deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

module.exports = router;