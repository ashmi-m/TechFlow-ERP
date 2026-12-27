

const mongoose = require("mongoose");

const leaveBalanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    year: {
      type: Number,
      required: true,
    },

    leaveType: {
      type: String,
      enum: ["Casual Leave", "Sick Leave", "Annual Leave"],
      required: true,
    },

    totalAllowance: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

// One balance record per employee, leave type and year.
leaveBalanceSchema.index(
  { employee: 1, year: 1, leaveType: 1 },
  { unique: true }
);

module.exports = mongoose.model("LeaveBalance", leaveBalanceSchema);