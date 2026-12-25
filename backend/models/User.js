
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ['admin', 'project_manager', 'employee'],
      default: 'employee',
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Project Manager Profile Details
    phone: {
      type: String,
      trim: true,
      default: '',
    },

    location: {
      type: String,
      trim: true,
      default: '',
    },

    designation: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
  type: String,
  trim: true,
  default: '',
},

    about: {
      type: String,
      trim: true,
      default: '',
    },

    photo: {
      type: String,
      default: '',
    },
googleAccount: {
  email: {
    type: String,
    default: "",
  },
  refreshTokenEncrypted: {
    type: String,
    default: "",
    select: false,
  },
  connected: {
    type: Boolean,
    default: false,
  },
},
    // Project Manager Preferences
    preferences: {
      appearance: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'light',
      },
notifications: {
  emailNotifications: {
    type: Boolean,
    default: true,
  },
  projectUpdates: {
    type: Boolean,
    default: true,
  },
  taskAssignments: {
    type: Boolean,
    default: true,
  },
  taskDeadlines: {
    type: Boolean,
    default: true,
  },
  teamActivity: {
    type: Boolean,
    default: false,
  },
},

    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
