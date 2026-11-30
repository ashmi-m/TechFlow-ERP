
const express = require("express");
const router = express.Router();

const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const User = require("../models/User");

// Get logged-in employee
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

// Get start and end of today's date
const getTodayRange = () => {
  const now = new Date();

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );

  return { start, end };
};

// CHECK IN
router.post("/check-in", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const { start, end } = getTodayRange();

    let attendance = await Attendance.findOne({
      employee: employee._id,
      date: { $gte: start, $lt: end },
    });

    if (attendance && attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: "You have already checked in today.",
      });
    }

    if (!attendance) {
      attendance = new Attendance({
        employee: employee._id,
        date: start,
        checkIn: new Date(),
        status: "Present",
      });
    } else {
      attendance.checkIn = new Date();
      attendance.status = "Present";
    }

    await attendance.save();

    res.status(201).json({
      success: true,
      message: "Check-in successful!",
      attendance,
    });
  } catch (error) {
    console.error("Check-in Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to check in.",
    });
  }
});

// CHECK OUT
router.put("/check-out", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const { start, end } = getTodayRange();

    const attendance = await Attendance.findOne({
      employee: employee._id,
      date: { $gte: start, $lt: end },
    });

    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: "Please check in before checking out.",
      });
    }

    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        message: "You have already checked out today.",
      });
    }

    attendance.checkOut = new Date();

    const difference =
      attendance.checkOut.getTime() -
      attendance.checkIn.getTime();

    attendance.workingHours = Number(
      (difference / (1000 * 60 * 60)).toFixed(2)
    );

    await attendance.save();

    res.json({
      success: true,
      message: "Check-out successful!",
      attendance,
    });
  } catch (error) {
    console.error("Check-out Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to check out.",
    });
  }
});

// GET TODAY'S ATTENDANCE
router.get("/today", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const { start, end } = getTodayRange();

    const attendance = await Attendance.findOne({
      employee: employee._id,
      date: { $gte: start, $lt: end },
    });

    res.json({
      success: true,
      attendance,
    });
  } catch (error) {
    console.error("Today Attendance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch today's attendance.",
    });
  }
});

// GET ATTENDANCE HISTORY
router.get("/my-attendance", async (req, res) => {
  try {
    const employee = await getLoggedInEmployee(req);

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Employee account not found or inactive.",
      });
    }

    const attendance = await Attendance.find({
      employee: employee._id,
    }).sort({ date: -1 });

    res.json({
      success: true,
      attendance,
    });
  } catch (error) {
    console.error("Attendance History Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch attendance history.",
    });
  }
});

module.exports = router;