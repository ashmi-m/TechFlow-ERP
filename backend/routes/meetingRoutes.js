
const express = require("express");
const Meeting = require("../models/Meeting");
const { authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// GET: Fetch all meetings (Admin / PM / Employee)
router.get(
  "/",
  authorize("admin", "project_manager", "employee"),
  async (req, res) => {
    try {
      const meetings = await Meeting.find()
        .populate("createdBy", "name email role")
        .sort({ date: 1, startTime: 1 });

      res.status(200).json({
        success: true,
        count: meetings.length,
        meetings,
      });
    } catch (error) {
      console.error("Get Meetings Error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch meetings",
      });
    }
  }
);

// POST: Create meeting (Admin / PM)
router.post(
  "/",
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        meetingType,
        date,
        startTime,
        endTime,
        location,
      } = req.body;

      if (
        !title?.trim() ||
        !meetingType ||
        !date ||
        !startTime ||
        !endTime
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required meeting details",
        });
      }

      const meeting = await Meeting.create({
        title: title.trim(),
        description: description || "",
        meetingType,
        date,
        startTime,
        endTime,
        location: location || "",
        createdBy: req.user.userId,
      });

      res.status(201).json({
        success: true,
        message: "Meeting created successfully",
        meeting,
      });
    } catch (error) {
      console.error("Create Meeting Error:", error);
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);
// DELETE: Delete meeting (Admin / PM)
router.delete(
  "/:id",
  authorize("admin", "project_manager"),
  async (req, res) => {
    try {
      const meeting = await Meeting.findById(req.params.id);

      if (!meeting) {
        return res.status(404).json({
          success: false,
          message: "Meeting not found",
        });
      }

      // Admin can delete any meeting.
      // Project Manager can delete only their own meetings.
      if (
        req.user.role !== "admin" &&
        meeting.createdBy.toString() !== req.user.userId
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only delete meetings created by you",
        });
      }

      await Meeting.findByIdAndDelete(req.params.id);

      res.status(200).json({
        success: true,
        message: "Meeting deleted successfully",
      });
    } catch (error) {
      console.error("Delete Meeting Error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to delete meeting",
      });
    }
  }
);
module.exports = router;