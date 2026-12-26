const { google } = require("googleapis");
const crypto = require("crypto");

const User = require("../models/User");
const { decryptToken } = require("./googleTokenCrypto");

// Format meeting date as YYYY-MM-DD
const formatMeetingDate = (date) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Invalid meeting date.");
  }

  return parsedDate.toISOString().slice(0, 10);
};

// Build Google Calendar event details
const buildGoogleEvent = (meeting) => {
  const date = formatMeetingDate(meeting.date);

  return {
    summary: meeting.title,
    description: meeting.description || "",
    location: meeting.location || "",
    start: {
      dateTime: `${date}T${meeting.startTime}:00`,
      timeZone: "Asia/Kolkata",
    },
    end: {
      dateTime: `${date}T${meeting.endTime}:00`,
      timeZone: "Asia/Kolkata",
    },
  };
};

// Get authenticated Google Calendar client
const getGoogleCalendarClient = async (userId) => {
  const user = await User.findById(userId).select(
    "+googleAccount.refreshTokenEncrypted"
  );

  if (
    !user ||
    !user.googleAccount?.connected ||
    !user.googleAccount?.refreshTokenEncrypted
  ) {
    throw new Error("Google Calendar is not connected.");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  const refreshToken = decryptToken(
    user.googleAccount.refreshTokenEncrypted
  );

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  return google.calendar({
    version: "v3",
    auth: oauth2Client,
  });
};

// CREATE Google Calendar event + Google Meet
const createGoogleEvent = async (userId, meeting) => {
  const calendar = await getGoogleCalendarClient(userId);

  const response = await calendar.events.insert({
    calendarId: "primary",
    resource: {
      ...buildGoogleEvent(meeting),
      conferenceData: {
        createRequest: {
          requestId: crypto.randomUUID(),
          conferenceSolutionKey: {
            type: "hangoutsMeet",
          },
        },
      },
    },
    conferenceDataVersion: 1,
  });

  return {
    googleEventId: response.data.id,
    meetLink:
      response.data.hangoutLink ||
      response.data.conferenceData?.entryPoints?.find(
        (entry) => entry.entryPointType === "video"
      )?.uri ||
      null,
  };
};

// UPDATE Google Calendar event
const updateGoogleEvent = async (userId, googleEventId, meeting) => {
  const calendar = await getGoogleCalendarClient(userId);

  const response = await calendar.events.patch({
    calendarId: "primary",
    eventId: googleEventId,
    resource: buildGoogleEvent(meeting),
  });

  return response.data;
};

// DELETE Google Calendar event
const deleteGoogleEvent = async (userId, googleEventId) => {
  const calendar = await getGoogleCalendarClient(userId);

  await calendar.events.delete({
    calendarId: "primary",
    eventId: googleEventId,
  });
};

module.exports = {
  createGoogleEvent,
  updateGoogleEvent,
  deleteGoogleEvent,
};