const express = require("express");
const Meeting = require("../models/Meeting");
const User = require("../models/User");
const { authorize } = require("../middleware/authMiddleware");

const {
  createGoogleEvent,
  updateGoogleEvent,
  deleteGoogleEvent,
} = require("../utils/googleCalendarService");

const router = express.Router();

// Find the connected Admin Google account
const getConnectedAdminId = async () => {
  const admin = await User.findOne({
    role: "admin",
    "googleAccount.connected": true,
  }).select("_id");

  return admin?._id || null;
};

// GET: Fetch all meetings
router.get(
  "/",
  authorize("admin", "project_manager", "employee"),
  async (req, res) => {
    try {
      const meetings = await Meeting.find()
        .populate("createdBy", "name email role")
        .populate("project", "projectName projectCode")
        .populate("attendees", "name employeeId email")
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

// POST: Create meeting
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
        project,
        attendees,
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

      if (startTime >= endTime) {
        return res.status(400).json({
          success: false,
          message: "End time must be later than start time",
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
        project: project || null,
        attendees: attendees || [],
        createdBy: req.user.userId,
      });

      let googleSyncMessage = "Google Calendar not connected.";

      try {
        const adminId = await getConnectedAdminId();

        if (adminId) {
          const googleEvent = await createGoogleEvent(adminId, meeting);

          meeting.googleEventId = googleEvent.googleEventId;
          meeting.meetLink = googleEvent.meetLink;

          await meeting.save();

          googleSyncMessage = googleEvent.meetLink
            ? "Google Calendar event and Meet link created."
            : "Google Calendar event created, but Meet link was not returned.";
        }
      } catch (googleError) {
        console.error("Google Calendar Create Error:", googleError.message);
        googleSyncMessage = "Meeting saved, but Google Calendar sync failed.";
      }

      res.status(201).json({
        success: true,
        message: "Meeting created successfully",
        googleSyncMessage,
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

// DELETE: Delete meeting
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

      if (
        req.user.role !== "admin" &&
        meeting.createdBy.toString() !== req.user.userId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only delete meetings created by you",
        });
      }

      await Meeting.findByIdAndDelete(req.params.id);

      let googleSyncMessage = "";

      if (meeting.googleEventId) {
        try {
          const adminId = await getConnectedAdminId();

          if (adminId) {
            await deleteGoogleEvent(adminId, meeting.googleEventId);
            googleSyncMessage = "Google Calendar event deleted.";
          } else {
            googleSyncMessage = "Google event could not be deleted because the Admin account is disconnected.";
          }
        } catch (googleError) {
          console.error("Google Calendar Delete Error:", googleError.message);
          googleSyncMessage = "Meeting deleted locally, but Google Calendar deletion failed.";
        }
      }

      res.status(200).json({
        success: true,
        message: "Meeting deleted successfully",
        googleSyncMessage,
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

// PUT: Update meeting
router.put(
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

      if (
        req.user.role !== "admin" &&
        meeting.createdBy.toString() !== req.user.userId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only edit meetings created by you",
        });
      }

      const {
        title,
        description,
        meetingType,
        date,
        startTime,
        endTime,
        location,
        project,
        attendees,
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

      if (startTime >= endTime) {
        return res.status(400).json({
          success: false,
          message: "End time must be later than start time",
        });
      }

      meeting.title = title.trim();
      meeting.description = description || "";
      meeting.meetingType = meetingType;
      meeting.date = date;
      meeting.startTime = startTime;
      meeting.endTime = endTime;
      meeting.location = location || "";
      meeting.project = project || null;
      meeting.attendees = attendees || [];

      await meeting.save();

      let googleSyncMessage = "";

      if (meeting.googleEventId) {
        try {
          const adminId = await getConnectedAdminId();

          if (adminId) {
            await updateGoogleEvent(
              adminId,
              meeting.googleEventId,
              meeting
            );

            googleSyncMessage = "Google Calendar event updated.";
          } else {
            googleSyncMessage = "Google Calendar is disconnected. Local meeting was updated.";
          }
        } catch (googleError) {
          console.error("Google Calendar Update Error:", googleError.message);
          googleSyncMessage = "Meeting updated locally, but Google Calendar sync failed.";
        }
      }

      res.status(200).json({
        success: true,
        message: "Meeting updated successfully",
        googleSyncMessage,
        meeting,
      });
    } catch (error) {
      console.error("Update Meeting Error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to update meeting",
      });
    }
  }
);

module.exports = router;