import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminAttendance.css";

const API_URL = "http://localhost:5000/api";

function AdminAttendance() {
  const navigate = useNavigate();

  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAbsent, setMarkingAbsent] = useState(false);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");

  const getToken = () =>
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  // Get today's date in local YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Fetch attendance records
  const fetchAttendance = async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (selectedDate) {
        params.append("date", selectedDate);
      }

      if (selectedEmployee) {
        params.append("employee", selectedEmployee);
      }

      const response = await fetch(
        `${API_URL}/attendance/admin/all?${params.toString()}`,
        { headers: getHeaders() }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch attendance.");
      }

      setAttendance(data.attendance || []);
    } catch (error) {
      console.error("Attendance Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to load attendance",
        text: error.message,
        confirmButtonColor: "#285c49",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch employee list
  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_URL}/employees`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch employees.");
      }

      const employeeList = Array.isArray(data)
        ? data
        : data.employees || data.data || [];

      setEmployees(employeeList);
    } catch (error) {
      console.error("Employee Filter Error:", error);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [selectedDate, selectedEmployee]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Format time
  const formatTime = (time) => {
    if (!time) return "—";

    return new Date(time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  // Attendance statistics
  const stats = useMemo(() => {
    const present = attendance.filter(
      (item) => item.status === "Present"
    ).length;

    const absent = attendance.filter(
      (item) => item.status === "Absent"
    ).length;

    const leave = attendance.filter(
      (item) => item.status === "Leave"
    ).length;

    const totalHours = attendance.reduce(
      (total, item) => total + (Number(item.workingHours) || 0),
      0
    );

    return {
      total: attendance.length,
      present,
      absent,
      leave,
      totalHours: totalHours.toFixed(2),
    };
  }, [attendance]);

  // Reset filters
  const handleReset = () => {
    setSelectedDate("");
    setSelectedEmployee("");
  };

  // Admin Mark Absent
  const handleMarkAbsent = async () => {
    const activeEmployees = employees.filter(
      (employee) => employee.status === "Active"
    );

    if (activeEmployees.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No active employees",
        text: "There are no active employees available.",
        confirmButtonColor: "#285c49",
      });
      return;
    }

    const employeeOptions = activeEmployees.reduce((options, employee) => {
      options[employee._id] =
        `${employee.name} (${employee.employeeId || "No ID"})`;
      return options;
    }, {});

    const result = await Swal.fire({
      title: "Mark Employee Absent",
      html: `
        <div style="text-align:left; margin-top:15px;">
          <label for="absent-employee"
            style="display:block; margin-bottom:8px; font-weight:600;">
            Select Employee
          </label>

          <select id="absent-employee"
            class="swal2-select"
            style="width:100%; margin:0 0 20px;">
            <option value="">Choose an employee</option>
            ${activeEmployees
              .map(
                (employee) => `
                  <option value="${employee._id}">
                    ${employee.name} (${employee.employeeId || "No ID"})
                  </option>
                `
              )
              .join("")}
          </select>

          <label for="absent-date"
            style="display:block; margin-bottom:8px; font-weight:600;">
            Select Date
          </label>

          <input
            id="absent-date"
            type="date"
            class="swal2-input"
            max="${getTodayDate()}"
            value="${getTodayDate()}"
            style="width:100%; margin:0;"
          />
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Continue",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#285c49",
      cancelButtonColor: "#777",
      focusConfirm: false,

      preConfirm: () => {
        const employeeId =
          document.getElementById("absent-employee").value;

        const date =
          document.getElementById("absent-date").value;

        if (!employeeId) {
          Swal.showValidationMessage("Please select an employee.");
          return false;
        }

        if (!date) {
          Swal.showValidationMessage("Please select a date.");
          return false;
        }

        if (date > getTodayDate()) {
          Swal.showValidationMessage(
            "Future dates cannot be marked absent."
          );
          return false;
        }

        return { employeeId, date };
      },
    });

    if (!result.isConfirmed) return;

    const { employeeId, date } = result.value;

    const selectedEmployeeData = activeEmployees.find(
      (employee) => employee._id === employeeId
    );

    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Confirm Absence",
      text: `Are you sure you want to mark ${selectedEmployeeData.name} as absent on ${date}?`,
      showCancelButton: true,
      confirmButtonText: "Yes, mark absent",
      cancelButtonText: "Go back",
      confirmButtonColor: "#285c49",
    });

    if (!confirmation.isConfirmed) return;

    try {
      setMarkingAbsent(true);

      const response = await fetch(
        `${API_URL}/attendance/admin/mark-absent`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            employeeId,
            date,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark employee absent.");
      }

      await Swal.fire({
        icon: "success",
        title: "Marked Absent",
        text: data.message,
        confirmButtonColor: "#285c49",
      });

      // Refresh the attendance records
      await fetchAttendance();

    } catch (error) {
      console.error("Mark Absent Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Mark Absent",
        text: error.message,
        confirmButtonColor: "#285c49",
      });
    } finally {
      setMarkingAbsent(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to leave your workspace?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sign out",
      cancelButtonText: "Stay here",
      confirmButtonColor: "#285c49",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/");
    }
  };

  return (
    <div className="admin-attendance-layout">

      {/* SIDEBAR */}
      <aside className="attendance-sidebar">
        <div className="attendance-brand">
          <div className="brand-symbol">T</div>
          <div>
            <h2>TechFlow</h2>
            <span>ENTERPRISE</span>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="attendance-navigation">
          <button onClick={() => navigate("/dashboard")}>
            <span className="nav-icon">⌂</span>
            Dashboard
          </button>

          <button onClick={() => navigate("/employees")}>
            <span className="nav-icon">♙</span>
            Employees
          </button>

          <button onClick={() => navigate("/departments")}>
            <span className="nav-icon">▦</span>
            Departments
          </button>

          <button className="active">
            <span className="nav-icon">◷</span>
            Attendance
            <span className="active-indicator"></span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">✦</div>
            <div>
              <h4>Need assistance?</h4>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            <span>↪</span> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="attendance-main">

        <header className="attendance-topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> Attendance
          </div>

          <div className="topbar-right">
            <div className="admin-avatar">A</div>
            <div className="admin-info">
              <strong>Administrator</strong>
              <span>Admin Portal</span>
            </div>
          </div>
        </header>

        <div className="attendance-content">

          {/* PAGE HEADING */}
          <section className="attendance-heading">
            <div>
              <span className="page-eyebrow">PEOPLE MANAGEMENT</span>
              <h1>Attendance Overview</h1>
              <p>
                Monitor employee attendance and daily working hours
                from one place.
              </p>
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                className="refresh-button"
                onClick={fetchAttendance}
                disabled={loading}
              >
                <span>↻</span> Refresh
              </button>

              <button
                className="mark-absent-button"
                onClick={handleMarkAbsent}
                disabled={markingAbsent || loading}
              >
                <span>＋</span>
                {markingAbsent ? "Processing..." : "Mark Absent"}
              </button>
            </div>
          </section>

          {/* STATISTICS */}
          <section className="attendance-stats">

            <div className="attendance-stat-card">
              <div className="stat-top">
                <span>Total Records</span>
                <div className="stat-icon neutral">▤</div>
              </div>
              <h2>{stats.total}</h2>
              <p>Recorded attendance entries</p>
            </div>

            <div className="attendance-stat-card">
              <div className="stat-top">
                <span>Present</span>
                <div className="stat-icon green">✓</div>
              </div>
              <h2>{stats.present}</h2>
              <p>Recorded as present</p>
            </div>

            <div className="attendance-stat-card">
              <div className="stat-top">
                <span>Absent</span>
                <div className="stat-icon red">!</div>
              </div>
              <h2>{stats.absent}</h2>
              <p>Explicitly marked absent</p>
            </div>

            <div className="attendance-stat-card">
              <div className="stat-top">
                <span>Working Hours</span>
                <div className="stat-icon gold">◷</div>
              </div>
              <h2>{stats.totalHours}<small> hrs</small></h2>
              <p>Total recorded working hours</p>
            </div>

          </section>

          {/* FILTERS */}
          <section className="attendance-filter-card">

            <div className="filter-heading">
              <div>
                <h3>Attendance Records</h3>
                <p>Search and filter employee attendance.</p>
              </div>

              <button className="reset-filter" onClick={handleReset}>
                ↺ Reset filters
              </button>
            </div>

            <div className="attendance-filters">

              <div className="filter-field">
                <label>SELECT DATE</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <div className="filter-field">
                <label>SELECT EMPLOYEE</label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                >
                  <option value="">All Employees</option>

                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.employeeId})
                    </option>
                  ))}
                </select>
              </div>

            </div>
          </section>

          {/* ATTENDANCE TABLE */}
          <section className="attendance-table-card">

            <div className="table-heading">
              <div>
                <h3>Employee Attendance</h3>
                <p>
                  {attendance.length} attendance records found
                </p>
              </div>

              <span className="live-label">
                <span></span> LIVE DATA
              </span>
            </div>

            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>DEPARTMENT</th>
                    <th>DATE</th>
                    <th>CHECK IN</th>
                    <th>CHECK OUT</th>
                    <th>WORKING HOURS</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="table-message">
                        <div className="loading-spinner"></div>
                        Loading attendance records...
                      </td>
                    </tr>
                  ) : attendance.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="table-message">
                        <div className="empty-icon">◷</div>
                        <strong>No attendance records found</strong>
                        <span>
                          Try changing your filters or check back later.
                        </span>
                      </td>
                    </tr>
                  ) : (
                    attendance.map((record) => {
                      const employee = record.employee || {};

                      return (
                        <tr key={record._id}>
                          <td>
                            <div className="employee-cell">
                              <div className="employee-avatar">
                                {(employee.name || "E")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <strong>
                                  {employee.name || "Unknown Employee"}
                                </strong>
                                <span>
                                  {employee.employeeId || "—"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="department-text">
                              {employee.department || "—"}
                            </span>
                          </td>

                          <td>{formatDate(record.date)}</td>

                          <td className="time-cell">
                            {formatTime(record.checkIn)}
                          </td>

                          <td className="time-cell">
                            {formatTime(record.checkOut)}
                          </td>

                          <td>
                            <strong className="hours-value">
                              {Number(record.workingHours || 0).toFixed(2)} hrs
                            </strong>
                          </td>

                          <td>
                            <span
                              className={`attendance-status ${
                                (record.status || "")
                                  .toLowerCase()
                                  .replace(" ", "-")
                              }`}
                            >
                              <span></span>
                              {record.status || "Unspecified"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>
                Showing {attendance.length} recorded entries
              </span>
              <span>TechFlow ERP · Attendance Management</span>
            </div>

          </section>

          <footer className="attendance-footer">
            <span>© 2026 TechFlow ERP</span>
            <span>Designed for smarter teamwork.</span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default AdminAttendance;