
const express = require("express");
const router = express.Router();

const Leave = require("../models/Leave");
const Employee = require("../models/Employee");
const User = require("../models/User");

// =====================================
// HELPER: GET LOGGED-IN EMPLOYEE
// =====================================
const getLoggedInEmployee = async (req) => {
  const user = await User.findById(req.user.userId);

  if (!user || user.role !== "employee" || !user.isActive) {
    return null;
  }

  const employee = await Employee.findOne({
    email: user.email,
  });

  if (!employee || employee.status !== "Active") {
    return null;
  }

  return employee;
};

// =====================================
// HELPER: VERIFY ADMIN
// =====================================
const getAdmin = async (req) => {
  const user = await User.findById(req.user.userId);

  if (!user || user.role !== "admin" || !user.isActive) {
    return null;
  }

  return user;
};

// =====================================
// HELPER: VALIDATE DATE
// =====================================
const isValidDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);

  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
};

const getDateRange = (date) => {
  const [year, month, day] = date.split("-").map(Number);

  const start = new Date(year, month - 1, day);
  const end = new Date(year, month - 1, day + 1);

  return { start, end };
};

// =====================================
// EMPLOYEE: APPLY FOR LEAVE
// =====================================
router.post("/apply", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const { leaveType, startDate, endDate, reason } = req.body;

    const allowedTypes = [
      "Casual Leave",
      "Sick Leave",
      "Annual Leave",
      "Unpaid Leave",
      "Other",
    ];

    if (
      !allowedTypes.includes(leaveType) ||
      !isValidDate(startDate) ||
      !isValidDate(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid leave details.",
      });
    }

    if (typeof reason !== "string" || !reason.trim() || reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Reason is required and cannot exceed 500 characters.",
      });
    }

    const start = getDateRange(startDate).start;
    const end = getDateRange(endDate).start;

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be before start date.",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start < today) {
      return res.status(400).json({
        success: false,
        message: "Leave cannot be requested for past dates.",
      });
    }

    // Check overlapping pending or approved leave
    const existingLeave = await Leave.findOne({
      employee: employee._id,
      status: { $in: ["Pending", "Approved"] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (existingLeave) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending or approved leave during these dates.",
      });
    }

    const totalDays =
      Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

    const leave = await Leave.create({
      employee: employee._id,
      leaveType,
      startDate: start,
      endDate: getDateRange(endDate).end,
      totalDays,
      reason: reason.trim(),
      status: "Pending",
    });

    res.status(201).json({
      success: true,
      message: "Leave request submitted successfully.",
      leave,
    });
  } catch (error) {
    console.error("Apply Leave Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit leave request.",
    });
  }
});

// =====================================
// EMPLOYEE: GET MY LEAVE REQUESTS
// =====================================
router.get("/my-leaves", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const leaves = await Leave.find({
      employee: employee._id,
    })
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    console.error("My Leaves Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch leave requests.",
    });
  }
});

// =====================================
// EMPLOYEE: CANCEL PENDING LEAVE
// =====================================
router.put("/cancel/:id", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const { id } = req.params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave request ID.",
      });
    }

    const leave = await Leave.findOne({
      _id: id,
      employee: employee._id,
    });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found.",
      });
    }

    if (leave.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending leave requests can be cancelled.",
      });
    }

    leave.status = "Cancelled";
    await leave.save();

    res.status(200).json({
      success: true,
      message: "Leave request cancelled successfully.",
      leave,
    });
  } catch (error) {
    console.error("Cancel Leave Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to cancel leave request.",
    });
  }
});

// =====================================
// ADMIN: GET ALL LEAVE REQUESTS
// =====================================
router.get("/admin/all", async (req, res) => {
  try {
    const admin = await getAdmin(req);

    if (!admin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { status, employee } = req.query;
    const filter = {};

    const allowedStatuses = [
      "Pending",
      "Approved",
      "Rejected",
      "Cancelled",
    ];

    if (status) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid leave status.",
        });
      }

      filter.status = status;
    }

    if (employee) {
      if (!/^[0-9a-fA-F]{24}$/.test(employee)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID.",
        });
      }

      filter.employee = employee;
    }

    const leaves = await Leave.find(filter)
      .populate("employee", "employeeId name email department designation")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    console.error("Admin Leave Requests Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch leave requests.",
    });
  }
});

// =====================================
// ADMIN: APPROVE OR REJECT LEAVE
// =====================================
router.put("/admin/review/:id", async (req, res) => {
  try {
    const admin = await getAdmin(req);

    if (!admin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { id } = req.params;
    const { status, adminRemarks = "" } = req.body;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave request ID.",
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Approved or Rejected.",
      });
    }

    if (
      typeof adminRemarks !== "string" ||
      adminRemarks.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Admin remarks cannot exceed 500 characters.",
      });
    }

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found.",
      });
    }

    if (leave.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be reviewed.",
      });
    }

    // Prevent approving overlapping leave for the same employee
    if (status === "Approved") {
      const overlappingLeave = await Leave.findOne({
        _id: { $ne: leave._id },
        employee: leave.employee,
        status: "Approved",
        startDate: { $lte: leave.endDate },
        endDate: { $gte: leave.startDate },
      });

      if (overlappingLeave) {
        return res.status(409).json({
          success: false,
          message: "Another approved leave already exists for these dates.",
        });
      }
    }

    leave.status = status;
    leave.reviewedBy = admin._id;
    leave.reviewedAt = new Date();
    leave.adminRemarks = adminRemarks.trim();

    await leave.save();

    res.status(200).json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully.`,
      leave,
    });
  } catch (error) {
    console.error("Review Leave Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to review leave request.",
    });
  }
});

module.exports = router;