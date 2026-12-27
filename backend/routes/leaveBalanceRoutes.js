

const express = require("express");
const router = express.Router();

const LeaveBalance = require("../models/LeaveBalance");
const Leave = require("../models/Leave");
const Employee = require("../models/Employee");
const User = require("../models/User");

// =====================================
// DEFAULT ANNUAL LEAVE ALLOWANCES
// =====================================
const DEFAULT_ALLOWANCES = {
  "Casual Leave": 12,
  "Sick Leave": 12,
  "Annual Leave": 15,
};

const LEAVE_TYPES = Object.keys(DEFAULT_ALLOWANCES);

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
// HELPER: VALIDATE YEAR
// =====================================
const getValidYear = (year) => {
  const parsedYear = Number(year);

  if (
    !Number.isInteger(parsedYear) ||
    parsedYear < 2000 ||
    parsedYear > 2100
  ) {
    return null;
  }

  return parsedYear;
};

// =====================================
// HELPER: GET OR CREATE BALANCES
// =====================================
const getOrCreateBalances = async (employeeId, year) => {
  const balances = [];

  for (const leaveType of LEAVE_TYPES) {
    let balance = await LeaveBalance.findOne({
      employee: employeeId,
      year,
      leaveType,
    });

    if (!balance) {
      balance = await LeaveBalance.create({
        employee: employeeId,
        year,
        leaveType,
        totalAllowance: DEFAULT_ALLOWANCES[leaveType],
      });
    }

    balances.push(balance);
  }

  return balances;
};

// =====================================
// HELPER: CALCULATE USED LEAVE DAYS
// =====================================
const getUsedLeaveDays = async (employeeId, year, leaveType) => {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const leaves = await Leave.find({
    employee: employeeId,
    leaveType,
    status: "Approved",
    startDate: { $lt: nextYearStart },
    endDate: { $gte: yearStart },
  });

  let usedDays = 0;

  for (const leave of leaves) {
    const start = Math.max(
      leave.startDate.getTime(),
      yearStart.getTime()
    );

    const end = Math.min(
      leave.endDate.getTime(),
      nextYearStart.getTime() - 86400000
    );

    if (end >= start) {
      usedDays +=
        Math.floor((end - start) / 86400000) + 1;
    }
  }

  return usedDays;
};

// =====================================
// EMPLOYEE: GET MY LEAVE BALANCE
// =====================================
router.get("/my", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const year = getValidYear(req.query.year || new Date().getFullYear());

    if (!year) {
      return res.status(400).json({
        success: false,
        message: "Invalid year.",
      });
    }

    const balances = await getOrCreateBalances(employee._id, year);

    const result = await Promise.all(
      balances.map(async (balance) => {
        const used = await getUsedLeaveDays(
          employee._id,
          year,
          balance.leaveType
        );

        return {
          leaveType: balance.leaveType,
          totalAllowance: balance.totalAllowance,
          used,
          available: Math.max(0, balance.totalAllowance - used),
        };
      })
    );

    res.status(200).json({
      success: true,
      year,
      balances: result,
    });
  } catch (error) {
    console.error("My Leave Balance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch leave balance.",
    });
  }
});

// =====================================
// ADMIN: GET ALL EMPLOYEE BALANCES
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

    const year = getValidYear(req.query.year || new Date().getFullYear());

    if (!year) {
      return res.status(400).json({
        success: false,
        message: "Invalid year.",
      });
    }

    const employees = await Employee.find({
      status: "Active",
    }).select("employeeId name email department designation");

    const result = await Promise.all(
      employees.map(async (employee) => {
        const balances = await getOrCreateBalances(employee._id, year);

        const leaveBalances = await Promise.all(
          balances.map(async (balance) => {
            const used = await getUsedLeaveDays(
              employee._id,
              year,
              balance.leaveType
            );

            return {
              leaveType: balance.leaveType,
              totalAllowance: balance.totalAllowance,
              used,
              available: Math.max(0, balance.totalAllowance - used),
            };
          })
        );

        return {
          employee,
          balances: leaveBalances,
        };
      })
    );

    res.status(200).json({
      success: true,
      year,
      count: result.length,
      employees: result,
    });
  } catch (error) {
    console.error("Admin Leave Balance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch employee leave balances.",
    });
  }
});

// =====================================
// ADMIN: UPDATE EMPLOYEE ALLOWANCES
// =====================================
router.put("/admin/:employeeId", async (req, res) => {
  try {
    const admin = await getAdmin(req);

    if (!admin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { employeeId } = req.params;
    const { year, allowances } = req.body;

    if (!/^[0-9a-fA-F]{24}$/.test(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID.",
      });
    }

    const selectedYear = getValidYear(year);

    if (!selectedYear) {
      return res.status(400).json({
        success: false,
        message: "Invalid year.",
      });
    }

    if (!allowances || typeof allowances !== "object" || Array.isArray(allowances)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid leave allowances.",
      });
    }

    for (const leaveType of LEAVE_TYPES) {
      const value = allowances[leaveType];

      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 365
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid allowance for ${leaveType}.`,
        });
      }
    }

    const employee = await Employee.findById(employeeId);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    const updatedBalances = [];

    for (const leaveType of LEAVE_TYPES) {
      const balance = await LeaveBalance.findOneAndUpdate(
        {
          employee: employeeId,
          year: selectedYear,
          leaveType,
        },
        {
          $set: {
            totalAllowance: allowances[leaveType],
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      updatedBalances.push(balance);
    }

    res.status(200).json({
      success: true,
      message: "Leave allowances updated successfully.",
      balances: updatedBalances,
    });
  } catch (error) {
    console.error("Update Leave Balance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update leave allowances.",
    });
  }
});

module.exports = router;