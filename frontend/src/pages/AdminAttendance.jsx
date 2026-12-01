import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminAttendance.css";

const API_URL = "http://localhost:5000/api";

function AdminAttendance() {
  const navigate = useNavigate();

  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [employeesLoading, setEmployeesLoading] = useState(true);

  const [markingAbsent, setMarkingAbsent] = useState(false);
  const [updatingAttendance, setUpdatingAttendance] = useState(false);
  const [deletingAttendance, setDeletingAttendance] = useState(false);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");

  // =====================================
  // AUTHENTICATION
  // =====================================

  const getToken = () =>
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  // =====================================
  // DATE HELPERS
  // =====================================

  const getTodayDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "—";

    return new Date(time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // =====================================
  // FETCH ATTENDANCE
  // =====================================

  const fetchAttendance = useCallback(async () => {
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
        {
          headers: getHeaders(),
        }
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
        title: "Unable to Load Attendance",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedEmployee]);

  // =====================================
  // FETCH EMPLOYEES
  // =====================================

  const fetchEmployees = useCallback(async () => {
    try {
      setEmployeesLoading(true);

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
    } finally {
      setEmployeesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // =====================================
  // ATTENDANCE STATISTICS
  // =====================================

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

    const halfDay = attendance.filter(
      (item) => item.status === "Half Day"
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
      halfDay,
      totalHours: totalHours.toFixed(2),
    };
  }, [attendance]);

  // =====================================
  // RESET FILTERS
  // =====================================

  const handleReset = () => {
    setSelectedDate("");
    setSelectedEmployee("");
  };

  // =====================================
  // ADMIN: EDIT ATTENDANCE
  // =====================================

  const handleEditAttendance = async (record) => {
    const escapeHtml = (value) =>
      String(value || "").replace(/[&<>"']/g, (character) => {
        const entities = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        };

        return entities[character];
      });

    const result = await Swal.fire({
      title: "Edit Attendance",
      html: `
        <div style="text-align:left; margin-top:15px;">

          <label for="edit-status"
            style="display:block; margin-bottom:7px; font-weight:600;">
            Attendance Status
          </label>

          <select id="edit-status"
            class="swal2-select"
            style="width:100%; margin:0 0 18px;">

            <option value="Present" ${
              record.status === "Present" ? "selected" : ""
            }>Present</option>

            <option value="Absent" ${
              record.status === "Absent" ? "selected" : ""
            }>Absent</option>

            <option value="Leave" ${
              record.status === "Leave" ? "selected" : ""
            }>Leave</option>

            <option value="Half Day" ${
              record.status === "Half Day" ? "selected" : ""
            }>Half Day</option>

          </select>

          <label for="edit-hours"
            style="display:block; margin-bottom:7px; font-weight:600;">
            Working Hours
          </label>

          <input
            id="edit-hours"
            type="number"
            class="swal2-input"
            min="0"
            max="24"
            step="0.25"
            value="${Number(record.workingHours || 0)}"
            style="width:100%; margin:0 0 18px;"
          />

          <label for="edit-notes"
            style="display:block; margin-bottom:7px; font-weight:600;">
            Notes
          </label>

          <textarea
            id="edit-notes"
            class="swal2-textarea"
            maxlength="500"
            placeholder="Enter attendance notes..."
            style="width:100%; margin:0; height:100px;"
          >${escapeHtml(record.notes)}</textarea>

        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Save Changes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#08785B",
      cancelButtonColor: "#777",
      focusConfirm: false,

      preConfirm: () => {
        const status = document.getElementById("edit-status").value;

        const workingHoursValue =
          document.getElementById("edit-hours").value;

        const notes = document.getElementById("edit-notes").value;

        const workingHours = Number(workingHoursValue);

        if (workingHoursValue.trim() === "") {
          Swal.showValidationMessage("Please enter working hours.");
          return false;
        }

        if (
          !Number.isFinite(workingHours) ||
          workingHours < 0 ||
          workingHours > 24
        ) {
          Swal.showValidationMessage(
            "Working hours must be between 0 and 24."
          );
          return false;
        }

        if (notes.length > 500) {
          Swal.showValidationMessage(
            "Notes cannot exceed 500 characters."
          );
          return false;
        }

        return {
          status,
          workingHours,
          notes: notes.trim(),
        };
      },
    });

    if (!result.isConfirmed) return;

    try {
      setUpdatingAttendance(true);

      const response = await fetch(
        `${API_URL}/attendance/admin/update/${record._id}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify(result.value),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update attendance.");
      }

      await Swal.fire({
        icon: "success",
        title: "Attendance Updated",
        text: data.message || "Attendance updated successfully.",
        confirmButtonColor: "#08785B",
      });

      await fetchAttendance();
    } catch (error) {
      console.error("Update Attendance Error:", error);

      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setUpdatingAttendance(false);
    }
  };

  // =====================================
  // ADMIN: DELETE ATTENDANCE
  // =====================================

  const handleDeleteAttendance = async (record) => {
    const employeeName = record.employee?.name || "Unknown Employee";

    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Delete Attendance?",
      text: `Are you sure you want to delete the attendance record for ${employeeName}?`,
      footer: "This action cannot be undone.",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#777",
      reverseButtons: true,
    });

    if (!confirmation.isConfirmed) return;

    try {
      setDeletingAttendance(true);

      const response = await fetch(
        `${API_URL}/attendance/admin/delete/${record._id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete attendance.");
      }

      await Swal.fire({
        icon: "success",
        title: "Attendance Deleted",
        text: data.message || "Attendance record deleted successfully.",
        confirmButtonColor: "#08785B",
      });

      await fetchAttendance();
    } catch (error) {
      console.error("Delete Attendance Error:", error);

      Swal.fire({
        icon: "error",
        title: "Delete Failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setDeletingAttendance(false);
    }
  };

  // =====================================
  // ADMIN: MARK ABSENT
  // =====================================

  const handleMarkAbsent = async () => {
    const activeEmployees = employees.filter(
      (employee) => employee.status === "Active"
    );

    if (activeEmployees.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No Active Employees",
        text: "There are no active employees available.",
        confirmButtonColor: "#08785B",
      });

      return;
    }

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
                    ${String(employee.name || "Unknown Employee").replace(
                      /[&<>"']/g,
                      (character) =>
                        ({
                          "&": "&amp;",
                          "<": "&lt;",
                          ">": "&gt;",
                          '"': "&quot;",
                          "'": "&#39;",
                        })[character]
                    )}
                    (${String(employee.employeeId || "No ID")})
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
      confirmButtonColor: "#08785B",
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

    if (!selectedEmployeeData) return;

    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Confirm Absence",
      text: `Mark ${selectedEmployeeData.name} as absent on ${formatDate(
        `${date}T00:00:00`
      )}?`,
      showCancelButton: true,
      confirmButtonText: "Yes, Mark Absent",
      cancelButtonText: "Go Back",
      confirmButtonColor: "#08785B",
      cancelButtonColor: "#777",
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
        text: data.message || "Employee marked absent successfully.",
        confirmButtonColor: "#08785B",
      });

      await fetchAttendance();
    } catch (error) {
      console.error("Mark Absent Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Mark Absent",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setMarkingAbsent(false);
    }
  };

  // =====================================
  // ADMIN: LOGOUT
  // =====================================

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign Out?",
      text: "Are you sure you want to leave your workspace?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sign Out",
      cancelButtonText: "Stay Here",
      confirmButtonColor: "#08785B",
      cancelButtonColor: "#777",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/");
    }
  };

  // =====================================
  // UI
  // =====================================

  return (
    <div className="admin-attendance-layout">

      {/* SIDEBAR */}

      <aside className="attendance-sidebar">

        <div>
          <div className="attendance-brand">
            <div className="brand-symbol">T</div>

            <div>
              <h2>TechFlow</h2>
              <span>ENTERPRISE</span>
            </div>
          </div>

          <div className="sidebar-section-label">
            WORKSPACE
          </div>

          <nav className="attendance-navigation">

            <button
              type="button"
              onClick={() => navigate("/dashboard")}
            >
              <span className="nav-icon">⌂</span>
              Dashboard
            </button>

            <button
              type="button"
              onClick={() => navigate("/employees")}
            >
              <span className="nav-icon">♙</span>
              Employees
            </button>

            <button
              type="button"
              onClick={() => navigate("/departments")}
            >
              <span className="nav-icon">▦</span>
              Departments
            </button>

            <button
              type="button"
              className="active"
              onClick={() => navigate("/attendance")}
            >
              <span className="nav-icon">◷</span>
              Attendance
              <span className="active-indicator"></span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/attendance/monthly-report")}
            >
              <span className="nav-icon">▤</span>
              Monthly Report
            </button>

          </nav>
        </div>

        <div className="sidebar-bottom">

          <div className="sidebar-help">
            <div className="help-icon">✦</div>

            <div>
              <h4>Need Assistance?</h4>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <span>↪</span>
            Sign Out
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="attendance-main">

        {/* TOPBAR */}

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
              <span className="page-eyebrow">
                PEOPLE MANAGEMENT
              </span>

              <h1>Attendance Overview</h1>

              <p>
                Monitor employee attendance and daily working hours
                from one place.
              </p>
            </div>

            <div className="attendance-heading-actions">

              <button
                type="button"
                className="refresh-button"
                onClick={() => {
                  fetchAttendance();
                  fetchEmployees();
                }}
                disabled={loading || employeesLoading}
              >
                <span>↻</span>
                Refresh
              </button>

              <button
                type="button"
                className="mark-absent-button"
                onClick={handleMarkAbsent}
                disabled={
                  markingAbsent ||
                  loading ||
                  employeesLoading
                }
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

              <h2>
                {stats.totalHours}
                <small> hrs</small>
              </h2>

              <p>Total recorded working hours</p>
            </div>

          </section>

          {/* ADDITIONAL STATUS SUMMARY */}

          <section className="attendance-status-summary">
            <div>
              <span className="summary-dot present-dot"></span>
              Present: <strong>{stats.present}</strong>
            </div>

            <div>
              <span className="summary-dot absent-dot"></span>
              Absent: <strong>{stats.absent}</strong>
            </div>

            <div>
              <span className="summary-dot leave-dot"></span>
              Leave: <strong>{stats.leave}</strong>
            </div>

            <div>
              <span className="summary-dot halfday-dot"></span>
              Half Day: <strong>{stats.halfDay}</strong>
            </div>
          </section>

          {/* FILTERS */}

          <section className="attendance-filter-card">

            <div className="filter-heading">

              <div>
                <h3>Attendance Records</h3>
                <p>Search and filter employee attendance.</p>
              </div>

              <button
                type="button"
                className="reset-filter"
                onClick={handleReset}
                disabled={!selectedDate && !selectedEmployee}
              >
                ↺ Reset Filters
              </button>

            </div>

            <div className="attendance-filters">

              <div className="filter-field">
                <label htmlFor="attendance-date">
                  SELECT DATE
                </label>

                <input
                  id="attendance-date"
                  type="date"
                  value={selectedDate}
                  onChange={(event) =>
                    setSelectedDate(event.target.value)
                  }
                />
              </div>

              <div className="filter-field">
                <label htmlFor="attendance-employee">
                  SELECT EMPLOYEE
                </label>

                <select
                  id="attendance-employee"
                  value={selectedEmployee}
                  onChange={(event) =>
                    setSelectedEmployee(event.target.value)
                  }
                  disabled={employeesLoading}
                >
                  <option value="">
                    {employeesLoading
                      ? "Loading employees..."
                      : "All Employees"}
                  </option>

                  {employees.map((employee) => (
                    <option
                      key={employee._id}
                      value={employee._id}
                    >
                      {employee.name} ({employee.employeeId || "No ID"})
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
                <span></span>
                LIVE DATA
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
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (

                    <tr>
                      <td colSpan="8" className="table-message">
                        <div className="loading-spinner"></div>
                        Loading attendance records...
                      </td>
                    </tr>

                  ) : attendance.length === 0 ? (

                    <tr>
                      <td colSpan="8" className="table-message">
                        <div className="empty-icon">◷</div>

                        <strong>
                          No Attendance Records Found
                        </strong>

                        <span>
                          Try changing your filters or check back later.
                        </span>
                      </td>
                    </tr>

                  ) : (

                    attendance.map((record) => {
                      const employee = record.employee || {};

                      const statusClass = (record.status || "")
                        .toLowerCase()
                        .replace(/\s+/g, "-");

                      return (
                        <tr key={record._id}>

                          {/* EMPLOYEE */}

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

                          {/* DEPARTMENT */}

                          <td>
                            <span className="department-text">
                              {employee.department || "—"}
                            </span>
                          </td>

                          {/* DATE */}

                          <td>
                            {formatDate(record.date)}
                          </td>

                          {/* CHECK IN */}

                          <td className="time-cell">
                            {formatTime(record.checkIn)}
                          </td>

                          {/* CHECK OUT */}

                          <td className="time-cell">
                            {formatTime(record.checkOut)}
                          </td>

                          {/* WORKING HOURS */}

                          <td>
                            <strong className="hours-value">
                              {Number(record.workingHours || 0).toFixed(2)}
                              {" "}hrs
                            </strong>
                          </td>

                          {/* STATUS */}

                          <td>
                            <span
                              className={`attendance-status ${statusClass}`}
                            >
                              <span></span>
                              {record.status || "Unspecified"}
                            </span>
                          </td>

                          {/* ACTIONS */}

                          <td>
                            <div className="attendance-action-buttons">

                              <button
                                type="button"
                                className="attendance-edit-button"
                                onClick={() =>
                                  handleEditAttendance(record)
                                }
                                disabled={
                                  updatingAttendance ||
                                  deletingAttendance
                                }
                              >
                                ✎ Edit
                              </button>

                              <button
                                type="button"
                                className="attendance-delete-button"
                                onClick={() =>
                                  handleDeleteAttendance(record)
                                }
                                disabled={
                                  updatingAttendance ||
                                  deletingAttendance
                                }
                              >
                                {deletingAttendance
                                  ? "Deleting..."
                                  : "✕ Delete"}
                              </button>

                            </div>
                          </td>

                        </tr>
                      );
                    })

                  )}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}

            <div className="table-footer">
              <span>
                Showing {attendance.length} recorded entries
              </span>

              <span>
                TechFlow ERP · Attendance Management
              </span>
            </div>

          </section>

          {/* PAGE FOOTER */}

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