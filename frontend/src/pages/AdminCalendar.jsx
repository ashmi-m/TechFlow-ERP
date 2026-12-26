import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Swal from "sweetalert2";
import "./AdminCalendar.css";

const API_URL = "http://localhost:5000/api/meetings";
const PROJECTS_API = "http://localhost:5000/api/projects";
const EMPLOYEES_API = "http://localhost:5000/api/employees";

const INITIAL_FORM = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  meetingType: "Company Meeting",
  location: "",
  project: "",
  attendees: [],
};

const MEETING_COLORS = {
  "Company Meeting": "teal",
  "Team Meeting": "purple",
  "Project Meeting": "orange",
  "Important Event": "rose",
  Other: "gray",
};

// GET TOKEN
function getToken() {
  return (
    localStorage.getItem("token") ||
    sessionStorage.getItem("token")
  );
}

// FORMAT DATE
function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

// FORMAT TIME
function formatTime(time) {
  if (!time) return "";

  const [hours, minutes] = time.split(":");
  const date = new Date();

  date.setHours(Number(hours), Number(minutes));

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// GET DATE KEY
function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// GET MEETING STATUS
// GET MEETING STATUS
function getMeetingStatus(meeting, now = new Date()) {
  const meetingDate = String(meeting.date).slice(0, 10);

  const startDateTime = new Date(
    `${meetingDate}T${meeting.startTime}:00+05:30`
  );

  const endDateTime = new Date(
    `${meetingDate}T${meeting.endTime}:00+05:30`
  );

  if (now < startDateTime) {
    return "Upcoming";
  }

  if (now < endDateTime) {
    return "Ongoing";
  }

  return "Expired";
}
export default function AdminCalendar() {
  // STATES
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  const [meetings, setMeetings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [editingMeetingId, setEditingMeetingId] = useState(null);

  const [meetingForm, setMeetingForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState(null);
  const [googleConnected, setGoogleConnected] = useState(false);
const [googleEmail, setGoogleEmail] = useState("");
const [googleStatusLoading, setGoogleStatusLoading] = useState(true);

  const todayKey = getDateKey(new Date());

  const monthName = currentDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  // GET AUTH HEADERS
  const getAuthHeaders = () => {
    const token = getToken();

    if (!token) {
      throw new Error(
        "Authentication token not found. Please login again."
      );
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };


  // CONNECT GOOGLE ACCOUNT
async function handleGoogleConnect() {
  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/google/connect",
      {
        method: "GET",
        headers: getAuthHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Google connection failed");
    }

    if (!data.authUrl) {
      throw new Error("Google authorization URL not received");
    }

    window.location.href = data.authUrl;

  } catch (error) {
    console.error("Google connection error:", error);

    Swal.fire({
      icon: "error",
      title: "Google Connection Failed",
      text: error.message,
      confirmButtonColor: "#087f70",
    });
  }
}
  // FETCH GOOGLE CONNECTION STATUS
async function fetchGoogleStatus() {
  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/google/status",
      {
        headers: getAuthHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to check Google status");
    }

    setGoogleConnected(data.connected);
    setGoogleEmail(data.email || "");
  } catch (error) {
    console.error("Google status error:", error);
    setGoogleConnected(false);
    setGoogleEmail("");
  } finally {
    setGoogleStatusLoading(false);
  }
}
// DISCONNECT GOOGLE ACCOUNT
async function handleGoogleDisconnect() {
  const result = await Swal.fire({
    title: "Disconnect Google?",
    text: "Google Calendar sync will be disabled until you connect again.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, Disconnect",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#d33",
  });

  if (!result.isConfirmed) return;

  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/google/disconnect",
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to disconnect Google");
    }

    setGoogleConnected(false);
    setGoogleEmail("");

    await Swal.fire({
      icon: "success",
      title: "Google Disconnected",
      text: "You can now connect your Google account again.",
      confirmButtonColor: "#087f70",
    });
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Disconnect Failed",
      text: error.message,
      confirmButtonColor: "#087f70",
    });
  }
}

  // FETCH MEETINGS
  async function fetchMeetings() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch meetings");
      }

      setMeetings(data.meetings || []);
    } catch (error) {
      console.error("Fetch meetings error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // FETCH PROJECTS
  async function fetchProjects() {
    try {
      const response = await fetch(PROJECTS_API, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch projects");
      }

      setProjects(data.projects || []);
    } catch (error) {
      console.error("Fetch projects error:", error);
    }
  }

  // FETCH EMPLOYEES
  async function fetchEmployees() {
    try {
      const response = await fetch(EMPLOYEES_API, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch employees");
      }

      setEmployees(data.employees || []);
    } catch (error) {
      console.error("Fetch employees error:", error);
    }
  }

  // INITIAL DATA FETCH
  useEffect(() => {
    fetchMeetings();
    fetchProjects();
    fetchEmployees();
     fetchGoogleStatus();
  }, []);
  // AUTO UPDATE MEETING STATUS EVERY 30 SECONDS
useEffect(() => {
  const timer = setInterval(() => {
    setCurrentTime(new Date());
  }, 30000);

  return () => clearInterval(timer);
}, []);

  // CREATE / UPDATE MEETING
  async function handleMeetingSubmit(event) {
    event.preventDefault();

    const isEditing = Boolean(editingMeetingId);

    if (meetingForm.endTime <= meetingForm.startTime) {
      alert("End time must be later than start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        editingMeetingId
          ? `${API_URL}/${editingMeetingId}`
          : API_URL,
        {
          method: editingMeetingId ? "PUT" : "POST",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(meetingForm),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save meeting");
      }

      setMeetingForm(INITIAL_FORM);
      setShowMeetingModal(false);
      setEditingMeetingId(null);

      await fetchMeetings();

      await Swal.fire({
        icon: "success",
        title: isEditing ? "Meeting Updated!" : "Meeting Scheduled!",
        text: isEditing
          ? "Your meeting has been updated successfully."
          : "Your meeting has been successfully created.",
        confirmButtonText: "Great!",
        confirmButtonColor: "#087f70",
        timer: 2500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("Save meeting error:", error);

      await Swal.fire({
        icon: "error",
        title: "Unable to Save Meeting",
        text: error.message,
        confirmButtonColor: "#087f70",
      });
    } finally {
      setSaving(false);
    }
  }

  // CLOSE MEETING MODAL
  function closeMeetingModal() {
    if (saving) return;

    setShowMeetingModal(false);
    setMeetingForm(INITIAL_FORM);
    setEditingMeetingId(null);
    setError("");
  }

  // EDIT MEETING
  function handleEditMeeting(meeting) {
    setEditingMeetingId(meeting._id);

    setMeetingForm({
      title: meeting.title || "",
      description: meeting.description || "",
      meetingType: meeting.meetingType || "Team Meeting",
date: String(meeting.date).slice(0, 10),
      startTime: meeting.startTime || "",
      endTime: meeting.endTime || "",
      location: meeting.location || "",
      project: meeting.project?._id || meeting.project || "",
      attendees: (meeting.attendees || []).map((employee) =>
        typeof employee === "string" ? employee : employee._id
      ),
    });

    setError("");
    setShowMeetingModal(true);
  }

  // DELETE MEETING
  async function handleDeleteMeeting(meetingId) {
    const result = await Swal.fire({
      title: "Delete Meeting?",
      text: "Are you sure you want to delete this meeting? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d33",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(`${API_URL}/${meetingId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete meeting");
      }

      await fetchMeetings();

      await Swal.fire({
        icon: "success",
        title: "Meeting Deleted!",
        text: "The meeting has been deleted successfully.",
        confirmButtonColor: "#087f70",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("Delete meeting error:", error);

      await Swal.fire({
        icon: "error",
        title: "Unable to Delete",
        text: error.message,
        confirmButtonColor: "#087f70",
      });
    }
  }

  // CHANGE MONTH
  function changeMonth(direction) {
    setCurrentDate((previous) => {
      const updated = new Date(previous);
      updated.setMonth(updated.getMonth() + direction);
      return updated;
    });

    setSelectedDate(null);
  }

  // CURRENT MONTH DETAILS
  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();

  const firstDay = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  ).getDay();

  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  // GROUP MEETINGS BY DATE
  const meetingsByDate = useMemo(() => {
    const grouped = {};

    meetings.forEach((meeting) => {
   const key = String(meeting.date).slice(0, 10);

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(meeting);
    });

    return grouped;
  }, [meetings]);

 

  // STATISTICS
const totalMeetings = meetings.length;

const todaysMeetings = meetings.filter(
  (meeting) => String(meeting.date).slice(0, 10) === todayKey
).length;

// UPCOMING + ONGOING MEETINGS
const sortedUpcomingMeetings = meetings
.filter((meeting) => getMeetingStatus(meeting, currentTime) !== "Expired")
  .sort((a, b) => {
    const dateDifference =
      new Date(a.date) - new Date(b.date);

    if (dateDifference !== 0) return dateDifference;

    return (a.startTime || "").localeCompare(b.startTime || "");
  });

const upcomingMeetings = sortedUpcomingMeetings;

  // SELECTED DATE MEETINGS
  const selectedDateMeetings = selectedDate
    ? meetingsByDate[selectedDate] || []
    : [];

  // MEETING CATEGORY COUNTS
  const companyMeetings = meetings.filter(
    (meeting) => meeting.meetingType === "Company Meeting"
  ).length;

  const projectMeetings = meetings.filter(
    (meeting) => meeting.meetingType === "Project Meeting"
  ).length;

  const importantEvents = meetings.filter(
    (meeting) => meeting.meetingType === "Important Event"
  ).length;

  return (
    <div className="admin-layout">
      <Sidebar activeMenu="Calendar" />

      <main className="admin-main">
        <div className="calendar-content">

          {/* MEETING MODAL */}
          {showMeetingModal && (
            <div
              className="meeting-modal-overlay"
              onClick={closeMeetingModal}
            >
              <div
                className="meeting-modal"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="meeting-modal-header">
                  <div>
                    <span>CALENDAR MANAGEMENT</span>

                    <h2>
                      {editingMeetingId
                        ? "Edit Meeting"
                        : "Schedule a Meeting"}
                    </h2>

                    <p>
                      Bring your team together and stay organised.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="meeting-modal-close"
                    onClick={closeMeetingModal}
                    disabled={saving}
                  >
                    ×
                  </button>
                </div>

                <form
                  className="meeting-form"
                  onSubmit={handleMeetingSubmit}
                >
                  <label>
                    Meeting Title *

                    <input
                      type="text"
                      placeholder="e.g. Weekly Team Meeting"
                      value={meetingForm.title}
                      onChange={(event) =>
                        setMeetingForm({
                          ...meetingForm,
                          title: event.target.value,
                        })
                      }
                      required
                    />
                  </label>
                  {/* PROJECT SELECTION */}

                  {/* TEAM MEMBERS SELECTION */}
<label>
  Select Team Members

  <select
    multiple
    value={meetingForm.attendees}
    onChange={(event) => {
      const selectedEmployees = Array.from(
        event.target.selectedOptions,
        (option) => option.value
      );

      setMeetingForm({
        ...meetingForm,
        attendees: selectedEmployees,
      });
    }}
  >
    {employees.map((employee) => (
      <option key={employee._id} value={employee._id}>
        {employee.name} ({employee.employeeId})
      </option>
    ))}
  </select>

  <small>Hold Ctrl to select multiple team members.</small>
</label>
<label>
  Select Project

  <select
    value={meetingForm.project}
    onChange={(event) =>
      setMeetingForm({
        ...meetingForm,
        project: event.target.value,
      })
    }
  >
    <option value="">No Project Selected</option>

    {projects.map((project) => (
      <option key={project._id} value={project._id}>
        {project.projectName} ({project.projectCode})
      </option>
    ))}
  </select>
</label>

                  <label>
                    Description

                    <textarea
                      placeholder="Add meeting agenda or details..."
                      rows="3"
                      value={meetingForm.description}
                      onChange={(event) =>
                        setMeetingForm({
                          ...meetingForm,
                          description: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Meeting Type *

                    <select
                      value={meetingForm.meetingType}
                      onChange={(event) =>
                        setMeetingForm({
                          ...meetingForm,
                          meetingType: event.target.value,
                        })
                      }
                      required
                    >
                      <option>Company Meeting</option>
                      <option>Team Meeting</option>
                      <option>Project Meeting</option>
                      <option>Important Event</option>
                    </select>
                  </label>

                  <label>
                    Meeting Date *

                    <input
                      type="date"
                      value={meetingForm.date}
                      min={todayKey}
                      onChange={(event) =>
                        setMeetingForm({
                          ...meetingForm,
                          date: event.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <div className="meeting-time-row">
                    <label>
                      Start Time *

                      <input
                        type="time"
                        value={meetingForm.startTime}
                        onChange={(event) =>
                          setMeetingForm({
                            ...meetingForm,
                            startTime: event.target.value,
                          })
                        }
                        required
                      />
                    </label>

                    <label>
                      End Time *

                      <input
                        type="time"
                        value={meetingForm.endTime}
                        onChange={(event) =>
                          setMeetingForm({
                            ...meetingForm,
                            endTime: event.target.value,
                          })
                        }
                        required
                      />
                    </label>
                  </div>

                  <label>
                    Location / Meeting Link

                    <input
                      type="text"
                      placeholder="Office room or Google Meet link"
                      value={meetingForm.location}
                      onChange={(event) =>
                        setMeetingForm({
                          ...meetingForm,
                          location: event.target.value,
                        })
                      }
                    />
                  </label>

                  {error && (
                    <p className="calendar-form-error">
                      {error}
                    </p>
                  )}

                  <div className="meeting-form-actions">
                    <button
                      type="button"
                      className="meeting-cancel-btn"
                      onClick={closeMeetingModal}
                      disabled={saving}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="meeting-save-btn"
                      disabled={saving}
                    >
                      {saving
                        ? editingMeetingId
                          ? "Saving..."
                          : "Creating..."
                        : editingMeetingId
                          ? "Save Changes"
                          : "Create Meeting"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
{/* PAGE HEADING */}
<section className="calendar-heading">
  <div>
    <span className="calendar-eyebrow">
      WORKSPACE / CALENDAR
    </span>

    <h1>Company Calendar</h1>

    <p>
      Plan meetings, coordinate schedules and stay organised.
    </p>

    {!googleStatusLoading && (
      <div className="google-connection-status">
        {googleConnected ? (
          <span>✓ Google Connected — {googleEmail}</span>
        ) : (
          <span>Google Calendar is not connected</span>
        )}
      </div>
    )}
  </div>

  <div className="calendar-heading-actions">
    {googleConnected ? (
      <button
        type="button"
        className="google-connect-btn"
        onClick={handleGoogleDisconnect}
        disabled={googleStatusLoading}
      >
        Disconnect Google
      </button>
    ) : (
      <button
        type="button"
        className="google-connect-btn"
        onClick={handleGoogleConnect}
        disabled={googleStatusLoading}
      >
        {googleStatusLoading ? "Checking..." : "Connect Google"}
      </button>
    )}

    <button
      className="schedule-meeting-btn"
      type="button"
      onClick={() => {
        setEditingMeetingId(null);
        setMeetingForm(INITIAL_FORM);
        setError("");
        setShowMeetingModal(true);
      }}
    >
      + Schedule Meeting
    </button>
  </div>
</section>


          {/* ERROR MESSAGE */}
          {error && !showMeetingModal && (
            <div className="calendar-error">
              {error}

              <button type="button" onClick={fetchMeetings}>
                Retry
              </button>
            </div>
          )}

          {/* STATISTICS */}
          <section className="calendar-stats">
            <article className="calendar-stat-card">
              <span>Total Meetings</span>

              <strong>
                {loading ? "—" : totalMeetings}
              </strong>

              <small>All scheduled meetings</small>
            </article>

            <article className="calendar-stat-card">
              <span>Today's Meetings</span>

              <strong>
                {loading ? "—" : todaysMeetings}
              </strong>

              <small>Scheduled for today</small>
            </article>

            <article className="calendar-stat-card">
              <span>Upcoming Meetings</span>

              <strong>
                {loading ? "—" : upcomingMeetings.length}
              </strong>

              <small>Today and future meetings</small>
            </article>
          </section>

          {/* CALENDAR GRID */}
          <section className="calendar-main-grid">
            <article className="calendar-panel">
              <div className="calendar-toolbar">
                <div>
                  <h2>{monthName}</h2>

                  <p>Manage your company schedule</p>
                </div>

                <div className="calendar-navigation">
                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    aria-label="Previous month"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentDate(new Date());
                      setSelectedDate(null);
                    }}
                  >
                    Today
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="calendar-grid">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day) => (
                    <div className="calendar-weekday" key={day}>
                      {day}
                    </div>
                  )
                )}

                {calendarDays.map((day, index) => {
                  if (!day) {
                    return (
                      <div
                        className="calendar-day empty-day"
                        key={`empty-${index}`}
                      />
                    );
                  }

                  const date = new Date(
                    currentDate.getFullYear(),
                    currentDate.getMonth(),
                    day
                  );

                  const dateKey = getDateKey(date);

                  const dayMeetings =
                    meetingsByDate[dateKey] || [];

                  const isToday = dateKey === todayKey;

                  const isSelected =
                    selectedDate === dateKey;

                  return (
                    <button
                      type="button"
                      className={`calendar-day ${
                        isToday ? "today" : ""
                      } ${isSelected ? "selected" : ""}`}
                      key={dateKey}
                      onClick={() =>
                        setSelectedDate(
                          isSelected ? null : dateKey
                        )
                      }
                    >
                      <span className="calendar-day-number">
                        {day}
                      </span>

                      {dayMeetings.length > 0 && (
                        <div className="calendar-day-meetings">
                          {dayMeetings.slice(0, 2).map((meeting) => (
                            <span
                              key={meeting._id}
                              className={`calendar-event ${
                                MEETING_COLORS[
                                  meeting.meetingType
                                ] || "gray"
                              }`}
                            >
                              {meeting.title}
                            </span>
                          ))}

                          {dayMeetings.length > 2 && (
                            <small>
                              +{dayMeetings.length - 2} more
                            </small>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* SELECTED DATE DETAILS */}
              {selectedDate && (
                <div className="selected-date-panel">
                  <h3>
                    Meetings on {formatDate(selectedDate)}
                  </h3>

                  {selectedDateMeetings.length === 0 ? (
                    <p>No meetings scheduled for this date.</p>
                  ) : (
                    selectedDateMeetings.map((meeting) => (
                      <div
                        className="selected-meeting-item"
                        key={meeting._id}
                      >
                        <strong>{meeting.title}</strong>

                        <span>
                          {formatTime(meeting.startTime)} –{" "}
                          {formatTime(meeting.endTime)}
                        </span>

<small>{meeting.meetingType}</small>

<span
  className={`meeting-status ${getMeetingStatus(
    meeting,
    currentTime
  ).toLowerCase()}`}
>
  {getMeetingStatus(meeting, currentTime)}
</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>

            {/* SIDE PANEL */}
            <aside className="calendar-side-panel">
              <div className="calendar-side-heading">
                <div>
                  <span>YOUR SCHEDULE</span>
                  <h2>Upcoming Meetings</h2>
                </div>

                <span className="upcoming-count">
                  {sortedUpcomingMeetings.length}
                </span>
              </div>

              {loading ? (
                <p className="calendar-empty">
                  Loading meetings...
                </p>
              ) : sortedUpcomingMeetings.length === 0 ? (
                <div className="calendar-empty-state">
                  <div className="calendar-empty-icon">◷</div>

                  <h3>No meetings yet</h3>

                  <p>
                    Your upcoming meetings will appear here.
                  </p>
                </div>
              ) : (
                <div className="upcoming-meetings-list">
                  {sortedUpcomingMeetings.map((meeting) => (
                    <article
                      className="upcoming-meeting-card"
                      key={meeting._id}
                    >
                      <span
                        className={`meeting-type-indicator ${
                          MEETING_COLORS[
                            meeting.meetingType
                          ] || "gray"
                        }`}
                      />

                      <div className="upcoming-meeting-info">
                <div className="meeting-title-row">
  <h3>{meeting.title}</h3>

 <span className={`meeting-status ${getMeetingStatus(meeting, currentTime).toLowerCase()}`}>
  {getMeetingStatus(meeting, currentTime)}
</span>
</div>
<p>
  {meeting.date && !isNaN(new Date(meeting.date).getTime())
    ? new Date(meeting.date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Date unavailable"}
</p>

                        <span>
                          {formatTime(meeting.startTime)} –{" "}
                          {formatTime(meeting.endTime)}
                        </span>


{(meeting.meetLink || meeting.location) && (
  /^https?:\/\//i.test(
    meeting.meetLink || meeting.location
  ) ? (
    <a
      href={meeting.meetLink || meeting.location}
      target="_blank"
      rel="noopener noreferrer"
      className="join-meeting-link"
    >
      Join Meeting ↗
    </a>
  ) : (
    <small>{meeting.location}</small>
  )
)}


                        <button
                          type="button"
                          className="delete-meeting-btn"
                          onClick={() =>
                            handleDeleteMeeting(meeting._id)
                          }
                        >
                          Delete Meeting
                        </button>

                        <button
                          type="button"
                          className="edit-meeting-btn"
                          onClick={() => handleEditMeeting(meeting)}
                        >
                          Edit Meeting
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className="calendar-side-divider" />

              <h2 className="quick-overview-title">
                Quick Overview
              </h2>

              <div className="calendar-overview-item">
                <span className="overview-dot teal-dot" />
                <span>Company Meetings</span>
                <strong>{companyMeetings}</strong>
              </div>

              <div className="calendar-overview-item">
                <span className="overview-dot purple-dot" />
                <span>Project Meetings</span>
                <strong>{projectMeetings}</strong>
              </div>

              <div className="calendar-overview-item">
                <span className="overview-dot orange-dot" />
                <span>Important Events</span>
                <strong>{importantEvents}</strong>
              </div>
            </aside>
          </section>
        </div>
      </main>
    </div>
  );
}