
const express = require("express");
const mongoose = require("mongoose");

const Department = require("../models/Department");
const Employee = require("../models/Employee");

const router = express.Router();

// GET: Fetch all departments with automatic employee counts
router.get("/", async (req, res) => {
  try {
    const departments = await Department.find().sort({ createdAt: -1 });

    const departmentsWithCounts = await Promise.all(
      departments.map(async (department) => {
        const employeeCount = await Employee.countDocuments({
          department: department.name,
        });

        return {
          ...department.toObject(),
          employees: employeeCount,
        };
      })
    );

    return res.status(200).json(departmentsWithCounts);
  } catch (error) {
    console.error("Fetch departments error:", error);

    return res.status(500).json({
      message: "Failed to fetch departments.",
    });
  }
});

// POST: Add a new department
router.post("/", async (req, res) => {
  try {
    const { name, head, status } = req.body;

    if (!name?.trim() || !head?.trim()) {
      return res.status(400).json({
        message: "Please enter a valid department name and head.",
      });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Active or Inactive.",
      });
    }

    const department = await Department.create({
      departmentId: `DEP-${Date.now()}`,
      code: `DEPT-${Date.now()}`,
      name: name.trim(),
      head: head.trim(),
      employees: 0,
      status: status || "Active",
    });

    return res.status(201).json({
      message: "Department added successfully.",
      department: {
        ...department.toObject(),
        employees: 0,
      },
    });
  } catch (error) {
    console.error("Add department error:", error);

    return res.status(400).json({
      message: error.message,
    });
  }
});

// PUT: Update a department
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const { name, head, status } = req.body;

    if (!name?.trim() || !head?.trim()) {
      return res.status(400).json({
        message: "Please enter a valid department name and head.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Active or Inactive.",
      });
    }

    const existingDepartment = await Department.findById(req.params.id);

    if (!existingDepartment) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    const newName = name.trim();

    // Prevent renaming a department while employees use its old name.
    if (newName !== existingDepartment.name) {
      const assignedEmployees = await Employee.countDocuments({
        department: existingDepartment.name,
      });

      if (assignedEmployees > 0) {
        return res.status(400).json({
          message:
            "This department has assigned employees. Reassign those employees before renaming the department.",
        });
      }
    }

    existingDepartment.name = newName;
    existingDepartment.head = head.trim();
    existingDepartment.status = status;

    await existingDepartment.save();

    const employeeCount = await Employee.countDocuments({
      department: existingDepartment.name,
    });

    return res.status(200).json({
      message: "Department updated successfully.",
      department: {
        ...existingDepartment.toObject(),
        employees: employeeCount,
      },
    });
  } catch (error) {
    console.error("Update department error:", error);

    return res.status(400).json({
      message: error.message,
    });
  }
});

// DELETE: Delete a department
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    const assignedEmployees = await Employee.countDocuments({
      department: department.name,
    });

    if (assignedEmployees > 0) {
      return res.status(400).json({
        message:
          "Cannot delete this department because employees are assigned to it.",
      });
    }

    await Department.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Department deleted successfully.",
    });
  } catch (error) {
    console.error("Delete department error:", error);

    return res.status(500).json({
      message: "Failed to delete department.",
    });
  }
});

module.exports = router;
