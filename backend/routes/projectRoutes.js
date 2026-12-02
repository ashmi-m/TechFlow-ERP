
const express = require('express');
const Project = require('../models/Project');
const User = require('../models/User');
const Employee = require('../models/Employee');
const { authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// GET: Retrieve all projects (Admin / PM)
router.get('/', authorize('admin', 'project_manager'), async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { projectManager: req.user.userId };

    const projects = await Project.find(filter)
      .populate('projectManager', 'name email')
      .populate('teamMembers', 'name email employeeId designation status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error('Get Projects Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
    });
  }
});

// GET: Employee's assigned projects
router.get('/my-projects', authorize('employee'), async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const employee = await Employee.findOne({
      email: user.email,
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee record not found',
      });
    }

    const projects = await Project.find({
      teamMembers: employee._id,
    })
      .populate('projectManager', 'name email')
      .populate('teamMembers', 'name email employeeId')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      employee,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error('Employee Projects Error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET: Assignment options for Create Project form (Admin / PM)
router.get(
  '/assignment-options',
  authorize('admin', 'project_manager'),
  async (req, res) => {
    try {
      const [managers, employees] = await Promise.all([
        User.find({
          role: 'project_manager',
          isActive: true,
        })
          .select('name email')
          .sort({ name: 1 }),

        Employee.find({
          status: 'Active',
        })
          .select(
            'name email employeeId department designation photo status'
          )
          .sort({ name: 1 }),
      ]);

      res.status(200).json({
        success: true,
        managers,
        employees,
      });
    } catch (error) {
      console.error('Assignment Options Error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to fetch assignment options',
      });
    }
  }
);

// GET: Retrieve one project (Admin / PM)
router.get('/:id', authorize('admin', 'project_manager'), async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== 'admin') {
      filter.projectManager = req.user.userId;
    }

    const project = await Project.findOne(filter)
      .populate('projectManager', 'name email')
      .populate('teamMembers', 'name email employeeId');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied',
      });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    console.error('Get Project Error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch project',
    });
  }
});

// POST: Create a project (Admin / PM)
router.post('/', authorize('admin', 'project_manager'), async (req, res) => {
  try {
    const {
      projectName,
      projectCode,
      description,
      teamMembers = [],
      startDate,
      deadline,
      priority,
      status,
      progress,
    } = req.body;

    // Basic validation
    if (!projectName?.trim() || !projectCode?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Project name and project code are required',
      });
    }

    if (!startDate || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Start date and deadline are required',
      });
    }

    if (new Date(deadline) < new Date(startDate)) {
      return res.status(400).json({
        success: false,
        message: 'Deadline cannot be earlier than start date',
      });
    }

    // Validate team members
    if (!Array.isArray(teamMembers)) {
      return res.status(400).json({
        success: false,
        message: 'Team members must be an array',
      });
    }

    const uniqueTeamMembers = [...new Set(teamMembers)];

    if (
      uniqueTeamMembers.some(
        (id) => !/^[0-9a-fA-F]{24}$/.test(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'One or more team member IDs are invalid',
      });
    }

    if (uniqueTeamMembers.length > 0) {
      const validEmployees = await Employee.find({
        _id: { $in: uniqueTeamMembers },
        status: 'Active',
      }).select('_id');

      if (validEmployees.length !== uniqueTeamMembers.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more selected employees are unavailable',
        });
      }
    }

    // Determine project manager
    let projectManagerId;

    if (req.user.role === 'project_manager') {
      // PM automatically becomes the project manager
      projectManagerId = req.user.userId;
    } else {
      // Admin must select a project manager
      projectManagerId = req.body.projectManager;

      if (!/^[0-9a-fA-F]{24}$/.test(projectManagerId || '')) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid project manager',
        });
      }

      const manager = await User.findOne({
        _id: projectManagerId,
        role: 'project_manager',
        isActive: true,
      });

      if (!manager) {
        return res.status(400).json({
          success: false,
          message: 'Selected project manager is unavailable',
        });
      }
    }

    // Create project using only allowed fields
    const projectData = {
      projectName: projectName.trim(),
      projectCode: projectCode.trim().toUpperCase(),
      description: description || '',
      projectManager: projectManagerId,
      teamMembers: uniqueTeamMembers,
      startDate,
      deadline,
      priority: priority || 'Medium',
      status: status || 'Planning',
      progress: progress ?? 0,
    };

    const project = await Project.create(projectData);

    const populatedProject = await Project.findById(project._id)
      .populate('projectManager', 'name email')
      .populate('teamMembers', 'name email employeeId designation status');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: populatedProject,
    });
  } catch (error) {
    console.error('Create Project Error:', error);

    res.status(error.code === 11000 ? 409 : 400).json({
      success: false,
      message:
        error.code === 11000
          ? 'Project code already exists'
          : error.message,
    });
  }
});

// PUT: Update a project (Admin / PM)
router.put('/:id', authorize('admin', 'project_manager'), async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== 'admin') {
      filter.projectManager = req.user.userId;
    }

    const updateData = { ...req.body };

    if (req.user.role === 'project_manager') {
      delete updateData.projectManager;
    }

    const project = await Project.findOneAndUpdate(filter, updateData, {
      new: true,
      runValidators: true,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE: Delete a project (Admin / PM)
router.delete('/:id', authorize('admin', 'project_manager'), async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== 'admin') {
      filter.projectManager = req.user.userId;
    }

    const project = await Project.findOneAndDelete(filter);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    console.error('Delete Project Error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to delete project',
    });
  }
});

module.exports = router;
