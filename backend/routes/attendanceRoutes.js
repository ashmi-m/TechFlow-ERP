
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

// Get today's date range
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

// GET EMPLOYEE ATTENDANCE HISTORY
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

// =====================================
// ADMIN: GET ALL EMPLOYEE ATTENDANCE
// =====================================
router.get("/admin/all", async (req, res) => {
  try {
    // Verify admin account
    const user = await User.findById(req.user.userId);

    if (!user || user.role !== "admin" || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { date, employee } = req.query;

    const filter = {};

    // Filter by selected date
    if (date) {
      const selectedDate = new Date(date);

      if (Number.isNaN(selectedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid date format.",
        });
      }

      const start = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate()
      );

      const end = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + 1
      );

      filter.date = { $gte: start, $lt: end };
    }

    // Filter by employee ID
    if (employee) {
      filter.employee = employee;
    }

    const attendance = await Attendance.find(filter)
      .populate(
        "employee",
        "employeeId name email department designation"
      )
      .sort({ date: -1, checkIn: -1 });

    res.status(200).json({
      success: true,
      count: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error("Admin Attendance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch employee attendance.",
    });
  }
});

router.post("/admin/mark-absent", async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user || user.role !== "admin" || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { employeeId, date } = req.body;

    if (!employeeId || !date) {
      return res.status(400).json({
        success: false,
        message: "Employee and date are required.",
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format.",
      });
    }

    const [year, month, day] = date.split("-").map(Number);
    const start = new Date(year, month - 1, day);

    if (
      start.getFullYear() !== year ||
      start.getMonth() !== month - 1 ||
      start.getDate() !== day
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid calendar date.",
      });
    }

    const end = new Date(year, month - 1, day + 1);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start > today) {
      return res.status(400).json({
        success: false,
        message: "Future dates cannot be marked absent.",
      });
    }

    const employee = await Employee.findById(employeeId);

    if (!employee || employee.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Active employee not found.",
      });
    }

    const existingAttendance = await Attendance.findOne({
      employee: employee._id,
      date: { $gte: start, $lt: end },
    });

    if (existingAttendance) {
      return res.status(409).json({
        success: false,
        message: "Attendance already exists for this employee on the selected date.",
      });
    }

    const attendance = await Attendance.create({
      employee: employee._id,
      date: start,
      status: "Absent",
      checkIn: null,
      checkOut: null,
      workingHours: 0,
    });

    res.status(201).json({
      success: true,
      message: `${employee.name} marked absent successfully.`,
      attendance,
    });

  } catch (error) {
    console.error("Mark Absent Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Attendance already exists for this employee on this date.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to mark employee absent.",
    });
  }
});

// =====================================
// ADMIN: UPDATE ATTENDANCE
// =====================================
router.put("/admin/update/:id", async (req, res) => {
  try {
    // Verify admin account
    const user = await User.findById(req.user.userId);

    if (!user || user.role !== "admin" || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { id } = req.params;
    const { status, workingHours, notes } = req.body;

    // Validate MongoDB attendance ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance ID.",
      });
    }

    // Validate status
    const allowedStatuses = [
      "Present",
      "Absent",
      "Leave",
      "Half Day",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance status.",
      });
    }

    // Validate working hours
    const hours = Number(workingHours);

    if (
      workingHours === "" ||
      workingHours === null ||
      workingHours === undefined ||
      !Number.isFinite(hours) ||
      hours < 0 ||
      hours > 24
    ) {
      return res.status(400).json({
        success: false,
        message: "Working hours must be between 0 and 24.",
      });
    }

    // Validate notes
    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid notes.",
      });
    }

    if (typeof notes === "string" && notes.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Notes cannot exceed 500 characters.",
      });
    }

    // Find attendance record
    const attendance = await Attendance.findById(id);

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: "Attendance record not found.",
      });
    }

    // Update attendance
    attendance.status = status;
    attendance.workingHours = hours;
    attendance.notes = notes !== undefined ? notes.trim() : attendance.notes;

    await attendance.save();

    res.status(200).json({
      success: true,
      message: "Attendance updated successfully.",
      attendance,
    });

  } catch (error) {
    console.error("Update Attendance Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update attendance.",
    });
  }
});

// =====================================
// ADMIN: DELETE ATTENDANCE
// =====================================
router.delete("/admin/delete/:id", async (req, res) => {
  try {
    // Verify admin account
    const user = await User.findById(req.user.userId);

    if (!user || user.role !== "admin" || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const { id } = req.params;

    // Validate attendance ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance ID.",
      });
    }

    // Find attendance record
    const attendance = await Attendance.findById(id);

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: "Attendance record not found.",
      });
    }

    // Delete attendance record
    await Attendance.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Attendance deleted successfully.",
    });

  } catch (error) {
    console.error("Delete Attendance Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete attendance.",
    });
  }
});

// =====================================
// ADMIN: MONTHLY ATTENDANCE REPORT
// =====================================
router.get("/admin/monthly-report", async (req, res) => {
  console.log("MONTHLY REPORT ROUTE CALLED");
  
  try {
    // Verify admin account
    const user = await User.findById(req.user.userId);

    if (!user || user.role !== "admin" || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }
const adidev = await Employee.findOne({ name: "Adidev" });

const adidevRecords = await Attendance.find({
  employee: adidev?._id,
});

console.log("ADIDEV DATABASE RECORDS:", adidevRecords);
    // Get month and year from query parameters
    const { month, year } = req.query;

    // Validate month and year
    const selectedMonth = Number(month);
    const selectedYear = Number(year);

    if (
      !Number.isInteger(selectedMonth) ||
      selectedMonth < 1 ||
      selectedMonth > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Month must be between 1 and 12.",
      });
    }

    if (
      !Number.isInteger(selectedYear) ||
      selectedYear < 2000 ||
      selectedYear > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid year.",
      });
    }

    // Calculate selected month's date range
    const startDate = new Date(
      selectedYear,
      selectedMonth - 1,
      1
    );

    const endDate = new Date(
      selectedYear,
      selectedMonth,
      1
    );

    // Get active employees
    const employees = await Employee.find({
      status: "Active",
    }).select(
      "employeeId name email department designation"
    );

    // Get attendance records for selected month
    const attendanceSummary = await Attendance.aggregate([
      {
        $match: {
          date: {
            $gte: startDate,
            $lt: endDate,
          },
        },
      },
      {
        $group: {
          _id: "$employee",

          totalDays: { $sum: 1 },

          present: {
            $sum: {
              $cond: [{ $eq: ["$status", "Present"] }, 1, 0],
            },
          },

          absent: {
            $sum: {
              $cond: [{ $eq: ["$status", "Absent"] }, 1, 0],
            },
          },

          leave: {
            $sum: {
              $cond: [{ $eq: ["$status", "Leave"] }, 1, 0],
            },
          },

          halfDay: {
            $sum: {
              $cond: [{ $eq: ["$status", "Half Day"] }, 1, 0],
            },
          },

          totalWorkingHours: {
            $sum: { $ifNull: ["$workingHours", 0] },
          },
        },
      },
    ]);

    // Combine employee details with attendance summary
    const report = employees.map((employee) => {
      const summary = attendanceSummary.find(
        (item) =>
          item._id.toString() === employee._id.toString()
      );

      return {
        employeeId: employee.employeeId,
        employeeMongoId: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        designation: employee.designation,

        totalDays: summary?.totalDays || 0,
        present: summary?.present || 0,
        absent: summary?.absent || 0,
        leave: summary?.leave || 0,
        halfDay: summary?.halfDay || 0,

        totalWorkingHours: Number(
          (summary?.totalWorkingHours || 0).toFixed(2)
        ),
      };
    });

    // Calculate overall totals
    const totals = report.reduce(
      (result, item) => {
        result.totalDays += item.totalDays;
        result.present += item.present;
        result.absent += item.absent;
        result.leave += item.leave;
        result.halfDay += item.halfDay;
        result.totalWorkingHours += item.totalWorkingHours;

        return result;
      },
      {
        totalDays: 0,
        present: 0,
        absent: 0,
        leave: 0,
        halfDay: 0,
        totalWorkingHours: 0,
      }
    );

    totals.totalWorkingHours = Number(
      totals.totalWorkingHours.toFixed(2)
    );

    return res.status(200).json({
      success: true,
      message: "Monthly attendance report generated successfully.",

      month: selectedMonth,
      year: selectedYear,

      employeeCount: employees.length,

      totals,
      report,
    });

  } catch (error) {
    console.error("Monthly Attendance Report Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate monthly attendance report.",
    });
  }
});

module.exports = router;
