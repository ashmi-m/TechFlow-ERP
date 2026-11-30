import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./EmployeeAttendance.css";

const API_URL = "http://localhost:5000/api/attendance";

// Date format: YYYY-MM-DD
const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Format time
const formatTime = (date) => {
  if (!date) return "--";

  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Format date
const formatDate = (date) => {
  if (!date) return "--";

  return new Date(date).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Format working hours
const formatWorkingHours = (hours) => {
  if (hours === null || hours === undefined) return "--";

  const totalMinutes = Math.round(Number(hours) * 60);

  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  return `${hrs}h ${mins}m`;
};

function EmployeeAttendance() {
  const navigate = useNavigate();

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [filter, setFilter] = useState("This Month");
  const [showDetails, setShowDetails] = useState(true);

  // Logged-in employee details
  const getUserDetails = () => {
    try {
      const userData =
        localStorage.getItem("user") ||
        sessionStorage.getItem("user");

      return userData ? JSON.parse(userData) : {};
    } catch {
      return {};
    }
  };

  const user = getUserDetails();

  const employeeName = user?.name || "Team Employee";

  const employeeInitials = employeeName
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Get authentication token
  const getToken = () => {
    const token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    if (!token) {
      throw new Error("Authentication token not found. Please login again.");
    }

    return token;
  };

  // API request headers
  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  // Fetch attendance from backend
  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getHeaders();

      const [todayResponse, historyResponse] = await Promise.all([
        fetch(`${API_URL}/today`, {
          method: "GET",
          headers,
        }),

        fetch(`${API_URL}/my-attendance`, {
          method: "GET",
          headers,
        }),
      ]);

      const todayData = await todayResponse.json();
      const historyData = await historyResponse.json();

      if (!todayResponse.ok) {
        throw new Error(
          todayData.message || "Unable to fetch today's attendance."
        );
      }

      if (!historyResponse.ok) {
        throw new Error(
          historyData.message || "Unable to fetch attendance history."
        );
      }

      setTodayAttendance(todayData.attendance || null);

      setAttendanceRecords(
        Array.isArray(historyData.attendance)
          ? historyData.attendance
          : []
      );
    } catch (err) {
      console.error("Attendance Fetch Error:", err);

      setError(err.message || "Something went wrong.");

      if (
        err.message?.includes("token") ||
        err.message?.includes("login")
      ) {
        navigate("/employee/login");
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // CHECK IN
  const handleCheckIn = async () => {
    try {
      setActionLoading(true);

      const response = await fetch(`${API_URL}/check-in`, {
        method: "POST",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Check-in failed.");
      }

      await Swal.fire({
        icon: "success",
        title: "Checked In!",
        text: "Your attendance has been recorded successfully.",
        confirmButtonColor: "#16866b",
      });

      await fetchAttendance();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Check-in Failed",
        text: err.message,
        confirmButtonColor: "#16866b",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // CHECK OUT
  const handleCheckOut = async () => {
    try {
      setActionLoading(true);

      const response = await fetch(`${API_URL}/check-out`, {
        method: "PUT",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Check-out failed.");
      }

      await Swal.fire({
        icon: "success",
        title: "Checked Out!",
        text: "Your working hours have been recorded successfully.",
        confirmButtonColor: "#16866b",
      });

      await fetchAttendance();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Check-out Failed",
        text: err.message,
        confirmButtonColor: "#16866b",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to logout?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16866b",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/employee/login");
    }
  };

  // Previous month
  const previousMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1
      )
    );
  };

  // Next month
  const nextMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        1
      )
    );
  };

  // Records for selected month
  const monthlyRecords = useMemo(() => {
    return attendanceRecords.filter((record) => {
      const date = new Date(record.date);

      return (
        date.getMonth() === currentDate.getMonth() &&
        date.getFullYear() === currentDate.getFullYear()
      );
    });
  }, [attendanceRecords, currentDate]);

  // Monthly statistics
  const statistics = useMemo(() => {
    const present = monthlyRecords.filter(
      (record) => record.status === "Present"
    ).length;

    const absent = monthlyRecords.filter(
      (record) => record.status === "Absent"
    ).length;

    const leave = monthlyRecords.filter(
      (record) => record.status === "Leave"
    ).length;

    const halfDay = monthlyRecords.filter(
      (record) => record.status === "Half Day"
    ).length;

    return {
      present,
      absent,
      leave,
      total: present + absent + leave + halfDay,
    };
  }, [monthlyRecords]);

  // Calendar information
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];

    // Empty calendar spaces
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // Actual days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateKey = getDateKey(date);

      const record = attendanceRecords.find(
        (item) => getDateKey(new Date(item.date)) === dateKey
      );

      days.push({
        day,
        date,
        record,
        isToday: dateKey === getDateKey(new Date()),
        isSelected: dateKey === getDateKey(selectedDate),
      });
    }

    return days;
  }, [currentDate, attendanceRecords, selectedDate]);

  // Selected attendance record
  const selectedRecord = useMemo(() => {
    return attendanceRecords.find(
      (record) =>
        getDateKey(new Date(record.date)) === getDateKey(selectedDate)
    );
  }, [attendanceRecords, selectedDate]);

  // History filter
  const filteredRecords = useMemo(() => {
    if (filter === "All Records") {
      return attendanceRecords;
    }

    return monthlyRecords;
  }, [attendanceRecords, monthlyRecords, filter]);

  // Select calendar date
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setShowDetails(true);
  };

  // Scroll to history
  const openHistory = () => {
    document
      .querySelector(".ea-history-card")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const monthName = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="ea-layout">

      {/* SIDEBAR */}
      <aside className="ea-sidebar">

        <div className="ea-brand">
          <div className="ea-brand-icon">T</div>

          <div>
            <h2>TechFlow</h2>
            <span>EMPLOYEE PORTAL</span>
          </div>
        </div>

        <div className="ea-sidebar-menu">

          <p className="ea-menu-label">MENU</p>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/dashboard")}
          >
            <span>▦</span>
            Dashboard
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/tasks")}
          >
            <span>☑</span>
            My Tasks
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/projects")}
          >
            <span>▤</span>
            My Projects
          </button>

          <button className="ea-nav-item active">
            <span>◷</span>
            My Attendance
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/profile")}
          >
            <span>◎</span>
            My Profile
          </button>

        </div>

        <div className="ea-sidebar-bottom">

          <button
            className="ea-nav-item"
            onClick={handleLogout}
          >
            <span>↪</span>
            Logout
          </button>

          <div className="ea-sidebar-version">
            Version 1.0.1
          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="ea-main">

        {/* TOPBAR */}
        <header className="ea-topbar">

          <div className="ea-breadcrumb">
            Employee Portal / <span>My Attendance</span>
          </div>

          <div className="ea-topbar-user">

            <div className="ea-user-avatar">
              {employeeInitials}
            </div>

            <div>
              <h4>{employeeName}</h4>
              <span>Employee</span>
            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}
        <section className="ea-content">

          {/* PAGE HEADING */}
          <div className="ea-page-heading">

            <div>
              <span className="ea-page-eyebrow">
                WORKPLACE MANAGEMENT
              </span>

              <h1>My Attendance</h1>

              <p>
                Track your working hours and attendance history.
              </p>
            </div>

            <div className="ea-current-date">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>

          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="ea-error">
              {error}

              <button onClick={fetchAttendance}>
                Retry
              </button>
            </div>
          )}

          {/* CHECK IN / CHECK OUT CARD */}
          <div className="ea-attendance-action-card">

            <div className="ea-action-info">

              <span className="ea-action-label">
                TODAY'S ATTENDANCE
              </span>

              <h2>
                {todayAttendance?.checkIn
                  ? todayAttendance?.checkOut
                    ? "Your workday is completed"
                    : "You're currently checked in"
                  : "Ready to start your day?"}
              </h2>

              <p>
                {todayAttendance?.checkIn
                  ? `Check-in time: ${formatTime(
                      todayAttendance.checkIn
                    )}`
                  : "Check in to record your attendance for today."}
              </p>

              {todayAttendance?.checkOut && (
                <p>
                  Check-out time: {formatTime(todayAttendance.checkOut)}
                </p>
              )}

            </div>

            <div className="ea-action-buttons">

              {!todayAttendance?.checkIn && (
                <button
                  className="ea-action-button"
                  onClick={handleCheckIn}
                  disabled={loading || actionLoading}
                >
                  {actionLoading ? "Please wait..." : "Check In"}
                </button>
              )}

              {todayAttendance?.checkIn &&
                !todayAttendance?.checkOut && (
                  <button
                    className="ea-action-button checkout"
                    onClick={handleCheckOut}
                    disabled={loading || actionLoading}
                  >
                    {actionLoading ? "Please wait..." : "Check Out"}
                  </button>
                )}

              {todayAttendance?.checkOut && (
                <span className="ea-action-status">
                  ✓ Completed
                </span>
              )}

            </div>

          </div>

          {/* STATISTICS */}
          <div className="ea-stats-grid">

            <div className="ea-stat-card">
              <div className="ea-stat-icon">▦</div>

              <div>
                <span>Total Recorded Days</span>
                <h2>{loading ? "--" : statistics.total}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">✓</div>

              <div>
                <span>Present</span>
                <h2>{loading ? "--" : statistics.present}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">◷</div>

              <div>
                <span>Absent</span>
                <h2>{loading ? "--" : statistics.absent}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">♧</div>

              <div>
                <span>Leave</span>
                <h2>{loading ? "--" : statistics.leave}</h2>
              </div>
            </div>

          </div>

          {/* CALENDAR */}
          <div className="ea-calendar-card">

            <div className="ea-section-header">

              <div>
                <h2>Attendance Calendar</h2>
                <p>Your monthly attendance overview</p>
              </div>

              <div className="ea-calendar-controls">

                <button onClick={previousMonth}>
                  ‹
                </button>

                <span>{monthName}</span>

                <button onClick={nextMonth}>
                  ›
                </button>

              </div>

            </div>

            <div className="ea-calendar-grid">

              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="ea-calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarDays.map((item, index) => {

                if (!item) {
                  return (
                    <div
                      className="ea-calendar-empty"
                      key={`empty-${index}`}
                    />
                  );
                }

                const status = item.record?.status?.toLowerCase();

                return (
                  <button
                    key={item.day}
                    className={[
                      "ea-calendar-day",
                      status ? `status-${status}` : "",
                      item.isToday ? "today" : "",
                      item.isSelected ? "selected" : "",
                    ].join(" ")}
                    onClick={() => handleDateSelect(item.date)}
                  >
                    <span>{item.day}</span>

                    {item.record && (
                      <span className="ea-calendar-dot" />
                    )}

                  </button>
                );
              })}

            </div>

            <div className="ea-calendar-legend">

              <span>
                <i className="present-dot" />
                Present
              </span>

              <span>
                <i className="absent-dot" />
                Absent
              </span>

              <span>
                <i className="leave-dot" />
                Leave
              </span>

            </div>

          </div>

          {/* ATTENDANCE HISTORY */}
          <div className="ea-history-card">

            <div className="ea-section-header">

              <div>
                <h2>Attendance History</h2>
                <p>Review your recorded attendance</p>
              </div>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="ea-history-filter"
              >
                <option>This Month</option>
                <option>All Records</option>
              </select>

            </div>

            {loading ? (
              <div className="ea-loading">
                Loading attendance records...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="ea-empty-state">
                <div>◷</div>
                <h3>No attendance records found</h3>
                <p>Your attendance records will appear here.</p>
              </div>
            ) : (

              <div className="ea-table-wrapper">

                <table className="ea-history-table">

                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Working Hours</th>
                      <th>Status</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredRecords.map((record) => (

                      <tr key={record._id}>

                        <td>{formatDate(record.date)}</td>

                        <td>{formatTime(record.checkIn)}</td>

                        <td>{formatTime(record.checkOut)}</td>

                        <td>
                          {formatWorkingHours(record.workingHours)}
                        </td>

                        <td>
                          <span
                            className={`ea-status-badge ${record.status?.toLowerCase()}`}
                          >
                            {record.status}
                          </span>
                        </td>

                        <td>
                          <button
                            className="ea-view-button"
                            onClick={() => {
                              handleDateSelect(new Date(record.date));
                            }}
                          >
                            View
                          </button>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

          {/* ATTENDANCE DETAILS DRAWER */}
          {showDetails && (

            <div className="ea-details-card">

              <div className="ea-section-header">

                <div>
                  <h2>Attendance Details</h2>
                  <p>{formatDate(selectedDate)}</p>
                </div>

                <button
                  className="ea-close-button"
                  onClick={() => setShowDetails(false)}
                >
                  ×
                </button>

              </div>

              {selectedRecord ? (

                <div className="ea-details-grid">

                  <div className="ea-detail-item">
                    <span>Check In</span>
                    <h3>{formatTime(selectedRecord.checkIn)}</h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Check Out</span>
                    <h3>{formatTime(selectedRecord.checkOut)}</h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Working Hours</span>
                    <h3>
                      {formatWorkingHours(selectedRecord.workingHours)}
                    </h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Break Duration</span>
                    <h3>
                      {selectedRecord.breakDuration ?? 0} minutes
                    </h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Overtime</span>
                    <h3>Not available</h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Shift</span>
                    <h3>Not configured</h3>
                  </div>

                  <div className="ea-detail-item">
                    <span>Status</span>
                    <h3>{selectedRecord.status}</h3>
                  </div>

                </div>

              ) : (

                <div className="ea-empty-state">
                  <h3>No attendance recorded</h3>
                  <p>
                    There is no attendance record for this date.
                  </p>
                </div>

              )}

            </div>

          )}

          {/* FOOTER NOTE */}
          <div className="ea-footer-note">
            Attendance information is based on your recorded check-in
            and check-out activity.
          </div>

        </section>

      </main>

    </div>
  );
}

export default EmployeeAttendance;