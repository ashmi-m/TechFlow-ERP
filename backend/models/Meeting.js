

const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    meetingType: {
      type: String,
      enum: [
        "Company Meeting",
        "Team Meeting",
        "Project Meeting",
            "Important Event",
       "Other",
      ],
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    location: {
      type: String,
      trim: true,
    },
  
googleEventId: {
  type: String,
  default: null,
},


meetLink: {
  type: String,
  default: null,
},
    project: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Project",
  default: null,
},

attendees: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
  },
],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Meeting", meetingSchema);