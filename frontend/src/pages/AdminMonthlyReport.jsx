import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminMonthlyReport.css";

const API_URL =
  "http://localhost:5000/api/attendance/admin/monthly-report";

const getStoredToken = () => {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("adminToken")
  );
};

const AdminMonthlyReport = () => {
  const navigate = useNavigate();
  const today = new Date();

  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [report, setReport] = useState([]);

  const [totals, setTotals] = useState({
    totalDays: 0,
    present: 0,
    absent: 0,
    leave: 0,
    halfDay: 0,
    totalWorkingHours: 0,
  });

  const [employeeCount, setEmployeeCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const months = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];

  const selectedMonth = months.find(
    (item) => item.value === Number(month)
  );

  // Fetch monthly attendance report
  const fetchMonthlyReport = useCallback(async () => {
    const token = getStoredToken();

    if (!token) {
      Swal.fire({
        icon: "warning",
        title: "Session Expired",
        text: "Please login again to continue.",
        confirmButtonColor: "#08785B",
      });

      navigate("/", { replace: true });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}?month=${month}&year=${year}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch monthly report."
        );
      }

      setReport(Array.isArray(data.report) ? data.report : []);

      setTotals({
        totalDays: Number(data.totals?.totalDays || 0),
        present: Number(data.totals?.present || 0),
        absent: Number(data.totals?.absent || 0),
        leave: Number(data.totals?.leave || 0),
        halfDay: Number(data.totals?.halfDay || 0),
        totalWorkingHours: Number(
          data.totals?.totalWorkingHours || 0
        ),
      });

      setEmployeeCount(Number(data.employeeCount || 0));
    } catch (error) {
      console.error("Monthly report error:", error);

      Swal.fire({
        icon: "error",
        title: "Report Loading Failed",
        text: error.message || "Something went wrong.",
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  }, [month, year, navigate]);

  useEffect(() => {
    fetchMonthlyReport();
  }, [fetchMonthlyReport]);

  // Search employees
  const filteredReport = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) {
      return report;
    }

    return report.filter((employee) => {
      const name = String(employee.name || "").toLowerCase();
      const employeeId = String(employee.employeeId || "").toLowerCase();
      const department = String(employee.department || "").toLowerCase();
      const email = String(employee.email || "").toLowerCase();

      return (
        name.includes(searchValue) ||
        employeeId.includes(searchValue) ||
        department.includes(searchValue) ||
        email.includes(searchValue)
      );
    });
  }, [report, search]);

  // Format working hours
  const formatWorkingHours = (hours) => {
    return `${Number(hours || 0).toFixed(2)} hrs`;
  };

  // Logout
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You will be logged out of your admin account.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#08785B",
      cancelButtonColor: "#78867D",
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      ["token", "user", "adminToken", "adminUser"].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      navigate("/", { replace: true });
    }
  };

  // Refresh report
  const handleRefresh = () => {
    fetchMonthlyReport();
  };

  // Export monthly attendance report as CSV
  const handleExportCSV = () => {
    if (loading) return;

    if (report.length === 0) {
      Swal.fire({
        icon: "info",
        title: "No Report Available",
        text: "There is no employee data available to export.",
        confirmButtonColor: "#08785B",
      });
      return;
    }

    const headers = [
      "Employee Name",
      "Employee ID",
      "Department",
      "Email",
      "Recorded Days",
      "Present",
      "Absent",
      "Leave",
      "Half Day",
      "Working Hours",
    ];

    const rows = report.map((employee) => [
      employee.name || "Unknown Employee",
      employee.employeeId || "",
      employee.department || "",
      employee.email || "",
      Number(employee.totalDays || 0),
      Number(employee.present || 0),
      Number(employee.absent || 0),
      Number(employee.leave || 0),
      Number(employee.halfDay || 0),
      Number(employee.totalWorkingHours || 0).toFixed(2),
    ]);

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `TechFlow_Attendance_${selectedMonth?.label}_${year}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    Swal.fire({
      icon: "success",
      title: "Report Exported!",
      text: "Your monthly attendance report has been downloaded successfully.",
      confirmButtonColor: "#08785B",
    });
  };

  return (
    <div className="monthly-report-layout">
      {/* Sidebar */}
      <aside className="monthly-sidebar">
        <div className="monthly-sidebar-brand">
          <div className="monthly-brand-icon">T</div>

          <div>
            <h2>TechFlow</h2>
            <span>ERP Management</span>
          </div>
        </div>

        <div className="monthly-sidebar-section">
          <p className="monthly-sidebar-label">MAIN MENU</p>

          <nav className="monthly-sidebar-nav">
            <button
              className="monthly-nav-item"
              onClick={() => navigate("/dashboard")}
            >
              <span>▦</span>
              Dashboard
            </button>

            <button
              className="monthly-nav-item"
              onClick={() => navigate("/employees")}
            >
              <span>♙</span>
              Employees
            </button>

            <button
              className="monthly-nav-item"
              onClick={() => navigate("/departments")}
            >
              <span>▤</span>
              Departments
            </button>

            <button
              className="monthly-nav-item"
              onClick={() => navigate("/attendance")}
            >
              <span>◷</span>
              Attendance
            </button>

            <button
              className="monthly-nav-item active"
              onClick={() => navigate("/monthly-report")}
            >
              <span>▥</span>
              Monthly Report
            </button>
          </nav>
        </div>

        <div className="monthly-sidebar-bottom">
          <div className="monthly-admin-profile">
            <div className="monthly-admin-avatar">A</div>

            <div className="monthly-admin-info">
              <h4>Administrator</h4>
              <span>Admin Account</span>
            </div>
          </div>

          <button
            className="monthly-logout-btn"
            onClick={handleLogout}
          >
            <span>↪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="monthly-main">
        {/* Topbar */}
        <header className="monthly-topbar">
          <div>
            <p className="monthly-breadcrumb">
              Admin <span>/</span> Attendance
            </p>
          </div>

          <div className="monthly-topbar-right">
            <span className="monthly-topbar-status">
              <span className="monthly-status-dot"></span>
              System Online
            </span>

            <div className="monthly-topbar-avatar">A</div>
          </div>
        </header>

        {/* Page Content */}
        <section className="monthly-content">
          {/* Page Heading */}
          <div className="monthly-page-heading">
            <div>
              <span className="monthly-eyebrow">
                ATTENDANCE MANAGEMENT
              </span>

              <h1>Monthly Attendance Report</h1>

              <p>
                Monitor employee attendance and working hours
                throughout the month.
              </p>
            </div>

            <div className="monthly-heading-icon">▥</div>
          </div>

          {/* Filters */}
          <div className="monthly-filter-card">
            <div className="monthly-filter-heading">
              <div>
                <h3>Report Period</h3>
                <p>Select a month and year to view attendance.</p>
              </div>

              <button
                className="monthly-refresh-btn"
                onClick={handleRefresh}
                disabled={loading}
              >
                <span>↻</span>
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>

            <div className="monthly-filter-controls">
              <div className="monthly-filter-group">
                <label htmlFor="report-month">Month</label>

                <select
                  id="report-month"
                  value={month}
                  onChange={(event) =>
                    setMonth(Number(event.target.value))
                  }
                >
                  {months.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="monthly-filter-group">
                <label htmlFor="report-year">Year</label>

                <select
                  id="report-year"
                  value={year}
                  onChange={(event) =>
                    setYear(Number(event.target.value))
                  }
                >
                  {Array.from(
                    { length: 6 },
                    (_, index) => today.getFullYear() - 5 + index
                  ).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="monthly-selected-period">
                <span>Selected Period</span>
                <strong>
                  {selectedMonth?.label} {year}
                </strong>
              </div>
            </div>
          </div>

          {/* Statistics Cards */}
          <div className="monthly-stats-grid">
            <div className="monthly-stat-card">
              <div className="monthly-stat-icon employees-icon">
                ♙
              </div>

              <div>
                <span>Total Employees</span>
                <h2>{employeeCount}</h2>
                <p>Employees included in report</p>
              </div>
            </div>

            <div className="monthly-stat-card">
              <div className="monthly-stat-icon present-icon">
                ✓
              </div>

              <div>
                <span>Present</span>
                <h2>{totals.present}</h2>
                <p>Present attendance records</p>
              </div>
            </div>

            <div className="monthly-stat-card">
              <div className="monthly-stat-icon absent-icon">
                ×
              </div>

              <div>
                <span>Absent</span>
                <h2>{totals.absent}</h2>
                <p>Absent attendance records</p>
              </div>
            </div>

            <div className="monthly-stat-card">
              <div className="monthly-stat-icon leave-icon">
                ◷
              </div>

              <div>
                <span>On Leave</span>
                <h2>{totals.leave}</h2>
                <p>Leave attendance records</p>
              </div>
            </div>
          </div>

          {/* Working Hours Summary */}
          <div className="monthly-hours-card">
            <div className="monthly-hours-icon">◷</div>

            <div className="monthly-hours-info">
              <span>Total Working Hours</span>
              <h2>
                {formatWorkingHours(totals.totalWorkingHours)}
              </h2>
              <p>
                Combined working hours from recorded attendance.
              </p>
            </div>

            <div className="monthly-hours-divider"></div>

            <div className="monthly-hours-extra">
              <span>Half Day Records</span>
              <strong>{totals.halfDay}</strong>
            </div>

            <div className="monthly-hours-extra">
              <span>Total Attendance Records</span>
              <strong>{totals.totalDays}</strong>
            </div>
          </div>

          {/* Employee Report Table */}
          <div className="monthly-table-card">
            <div className="monthly-table-header">
              <div>
                <h3>Employee Attendance Details</h3>
                <p>
                  Monthly attendance summary for all employees.
                </p>
              </div>

              <div className="monthly-table-actions">
                <div className="monthly-search-box">
                  <span>⌕</span>

                  <input
                    type="text"
                    placeholder="Search employees..."
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                  />
                </div>

                <button
                  className="monthly-export-btn"
                  onClick={handleExportCSV}
                  disabled={loading || report.length === 0}
                >
                  <span>↓</span>
                  Export CSV
                </button>
              </div>
            </div>

            <div className="monthly-table-wrapper">
              <table className="monthly-report-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Recorded Days</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Leave</th>
                    <th>Half Day</th>
                    <th>Working Hours</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8">
                        <div className="monthly-loading">
                          <div className="monthly-spinner"></div>
                          <p>Loading attendance report...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredReport.length > 0 ? (
                    filteredReport.map((employee, index) => (
                      <tr
                        key={
                          employee.employeeMongoId ||
                          employee.employeeId ||
                          index
                        }
                      >
                        <td>
                          <div className="monthly-employee-cell">
                            <div className="monthly-employee-avatar">
                              {String(employee.name || "E")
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

                        <td>{employee.department || "—"}</td>

                        <td>
                          <strong>
                            {Number(employee.totalDays || 0)}
                          </strong>
                        </td>

                        <td>
                          <span className="monthly-badge present-badge">
                            {Number(employee.present || 0)}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-badge absent-badge">
                            {Number(employee.absent || 0)}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-badge leave-badge">
                            {Number(employee.leave || 0)}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-badge halfday-badge">
                            {Number(employee.halfDay || 0)}
                          </span>
                        </td>

                        <td>
                          <strong className="monthly-working-hours">
                            {formatWorkingHours(
                              employee.totalWorkingHours
                            )}
                          </strong>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8">
                        <div className="monthly-empty-state">
                          <div className="monthly-empty-icon">▤</div>

                          <h3>
                            {search
                              ? "No Matching Employees"
                              : "No Attendance Records"}
                          </h3>

                          <p>
                            {search
                              ? "Try searching with another employee name or department."
                              : "There is no attendance data available for this period."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="monthly-table-footer">
              <span>
                Showing {filteredReport.length} of {employeeCount} employees
              </span>

              <span>
                {selectedMonth?.label} {year}
              </span>
            </div>
          </div>

          {/* Report Note */}
          <div className="monthly-report-note">
            <span className="monthly-note-icon">ⓘ</span>

            <p>
              <strong>Report Note:</strong> Attendance figures are
              calculated from recorded attendance entries. Employees
              without attendance records are also included with zero
              values.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AdminMonthlyReport;