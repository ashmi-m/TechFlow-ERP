

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminMonthlyReport.css";

const API_URL = "http://localhost:5000/api/attendance/admin/monthly-report";

function AdminMonthlyReport() {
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
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

  const fetchMonthlyReport = async () => {
    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        Swal.fire({
          icon: "warning",
          title: "Session expired",
          text: "Please login again to continue.",
          confirmButtonColor: "#315c49",
        });

        navigate("/");
        return;
      }

      const response = await fetch(
        `${API_URL}?month=${month}&year=${year}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch report.");
      }

      setReport(data.report || []);
      setTotals(
        data.totals || {
          totalDays: 0,
          present: 0,
          absent: 0,
          leave: 0,
          halfDay: 0,
          totalWorkingHours: 0,
        }
      );
      setEmployeeCount(data.employeeCount || 0);
    } catch (error) {
      console.error("Monthly Report Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to load report",
        text: error.message,
        confirmButtonColor: "#315c49",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyReport();
  }, [month, year]);

  const filteredReport = useMemo(() => {
    return report.filter((employee) => {
      const searchValue = search.toLowerCase();

      return (
        employee.name?.toLowerCase().includes(searchValue) ||
        employee.employeeId?.toLowerCase().includes(searchValue) ||
        employee.department?.toLowerCase().includes(searchValue) ||
        employee.email?.toLowerCase().includes(searchValue)
      );
    });
  }, [report, search]);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to leave your admin account?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, sign out",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#315c49",
      cancelButtonColor: "#8b9290",
    });

    if (result.isConfirmed) {
      localStorage.clear();
      sessionStorage.clear();
      navigate("/");
    }
  };

  const formatWorkingHours = (hours) => {
    return `${Number(hours || 0).toFixed(2)} hrs`;
  };

  return (
    <div className="monthly-report-page">

      {/* SIDEBAR */}
      <aside className="monthly-sidebar">

        <div className="monthly-brand">
          <div className="monthly-brand-icon">T</div>

          <div>
            <h2>TechFlow</h2>
            <span>ENTERPRISE</span>
          </div>
        </div>

        <div className="monthly-sidebar-label">
          WORKSPACE
        </div>

        <nav className="monthly-navigation">

          <button
            className="monthly-nav-item"
            onClick={() => navigate("/dashboard")}
          >
            <span className="monthly-nav-icon">⌂</span>
            Dashboard
          </button>

          <button
            className="monthly-nav-item"
            onClick={() => navigate("/employees")}
          >
            <span className="monthly-nav-icon">♙</span>
            Employees
          </button>

          <button
            className="monthly-nav-item"
            onClick={() => navigate("/departments")}
          >
            <span className="monthly-nav-icon">▦</span>
            Departments
          </button>

          <button
            className="monthly-nav-item"
            onClick={() => navigate("/attendance")}
          >
            <span className="monthly-nav-icon">◷</span>
            Attendance
          </button>

          <button className="monthly-nav-item active">
            <span className="monthly-nav-icon">▤</span>
            Monthly Report
          </button>

        </nav>

        <div className="monthly-sidebar-bottom">

          <div className="monthly-admin-profile">
            <div className="monthly-admin-avatar">A</div>

            <div className="monthly-admin-info">
              <strong>Administrator</strong>
              <span>Admin Account</span>
            </div>
          </div>

          <button
            className="monthly-logout-button"
            onClick={handleLogout}
          >
            <span>↪</span>
            Sign out
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="monthly-main">

        {/* TOP HEADER */}
        <header className="monthly-topbar">

          <div>
            <span className="monthly-breadcrumb">
              Workspace / Reports
            </span>

            <h2>Monthly Attendance</h2>
          </div>

          <div className="monthly-topbar-right">
            <div className="monthly-status-indicator"></div>
            <span>Admin Workspace</span>
          </div>

        </header>

        {/* PAGE CONTENT */}
        <section className="monthly-content">

          {/* INTRO */}
          <div className="monthly-page-intro">

            <div>
              <span className="monthly-eyebrow">
                PEOPLE ANALYTICS
              </span>

              <h1>Attendance Overview</h1>

              <p>
                A clear view of your team's attendance,
                working hours and monthly performance.
              </p>
            </div>

            <div className="monthly-date-display">
              <span>REPORT PERIOD</span>
              <strong>
                {months[month - 1]} {year}
              </strong>
            </div>

          </div>

          {/* FILTER SECTION */}
          <div className="monthly-filter-card">

            <div className="monthly-filter-heading">
              <div className="monthly-filter-icon">⌕</div>

              <div>
                <h3>Report Filters</h3>
                <p>Select a month and year to view attendance.</p>
              </div>
            </div>

            <div className="monthly-filter-controls">

              <div className="monthly-input-group">
                <label htmlFor="report-month">MONTH</label>

                <select
                  id="report-month"
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                >
                  {months.map((item, index) => (
                    <option key={item} value={index + 1}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="monthly-input-group">
                <label htmlFor="report-year">YEAR</label>

                <select
                  id="report-year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                >
                  {Array.from(
                    { length: 7 },
                    (_, index) => today.getFullYear() - 5 + index
                  ).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <button
                className="monthly-refresh-button"
                onClick={fetchMonthlyReport}
                disabled={loading}
              >
                <span>↻</span>
                {loading ? "Loading..." : "Refresh Report"}
              </button>

            </div>
          </div>

          {/* SUMMARY CARDS */}
          <div className="monthly-stats-grid">

            <div className="monthly-stat-card employees-stat">
              <div className="monthly-stat-top">
                <span className="monthly-stat-label">
                  TOTAL EMPLOYEES
                </span>
                <div className="monthly-stat-icon">♙</div>
              </div>

              <h2>{employeeCount}</h2>
              <p>Active team members</p>
            </div>

            <div className="monthly-stat-card present-stat">
              <div className="monthly-stat-top">
                <span className="monthly-stat-label">
                  PRESENT
                </span>
                <div className="monthly-stat-icon">✓</div>
              </div>

              <h2>{totals.present}</h2>
              <p>Recorded present days</p>
            </div>

            <div className="monthly-stat-card absent-stat">
              <div className="monthly-stat-top">
                <span className="monthly-stat-label">
                  ABSENT
                </span>
                <div className="monthly-stat-icon">−</div>
              </div>

              <h2>{totals.absent}</h2>
              <p>Recorded absent days</p>
            </div>

            <div className="monthly-stat-card leave-stat">
              <div className="monthly-stat-top">
                <span className="monthly-stat-label">
                  ON LEAVE
                </span>
                <div className="monthly-stat-icon">◷</div>
              </div>

              <h2>{totals.leave}</h2>
              <p>Recorded leave days</p>
            </div>

          </div>

          {/* WORKING HOURS SUMMARY */}
          <div className="monthly-hours-card">

            <div className="monthly-hours-icon">◴</div>

            <div className="monthly-hours-info">
              <span>TOTAL RECORDED WORKING HOURS</span>
              <h2>{formatWorkingHours(totals.totalWorkingHours)}</h2>
              <p>Combined working hours for the selected month</p>
            </div>

            <div className="monthly-hours-extra">
              <span>HALF DAYS</span>
              <strong>{totals.halfDay}</strong>
            </div>

          </div>

          {/* EMPLOYEE TABLE */}
          <div className="monthly-table-card">

            <div className="monthly-table-header">

              <div>
                <span className="monthly-eyebrow">
                  TEAM BREAKDOWN
                </span>

                <h2>Employee Attendance</h2>

                <p>
                  Monthly attendance summary for active employees.
                </p>
              </div>

              <div className="monthly-search-box">
                <span>⌕</span>

                <input
                  type="text"
                  placeholder="Search employees..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

            </div>

            <div className="monthly-table-wrapper">

              <table className="monthly-report-table">

                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>DEPARTMENT</th>
                    <th>RECORDED DAYS</th>
                    <th>PRESENT</th>
                    <th>ABSENT</th>
                    <th>LEAVE</th>
                    <th>HALF DAY</th>
                    <th>WORKING HOURS</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td colSpan="8" className="monthly-empty-state">
                        <div className="monthly-loader"></div>
                        Loading attendance report...
                      </td>
                    </tr>
                  ) : filteredReport.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="monthly-empty-state">
                        No employee records found.
                      </td>
                    </tr>
                  ) : (
                    filteredReport.map((employee) => (
                      <tr key={employee.employeeMongoId}>

                        <td>
                          <div className="monthly-employee-cell">
                            <div className="monthly-employee-avatar">
                              {employee.name?.charAt(0).toUpperCase()}
                            </div>

                            <div className="monthly-employee-details">
                              <strong>{employee.name}</strong>
                              <span>{employee.employeeId}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="monthly-department">
                            {employee.department || "—"}
                          </span>
                        </td>

                        <td>
                          <strong>{employee.totalDays}</strong>
                        </td>

                        <td>
                          <span className="monthly-count present-count">
                            {employee.present}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-count absent-count">
                            {employee.absent}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-count leave-count">
                            {employee.leave}
                          </span>
                        </td>

                        <td>
                          <span className="monthly-count halfday-count">
                            {employee.halfDay}
                          </span>
                        </td>

                        <td>
                          <strong className="monthly-working-hours">
                            {formatWorkingHours(employee.totalWorkingHours)}
                          </strong>
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>

              </table>

            </div>

            <div className="monthly-table-footer">
              <span>
                Showing {filteredReport.length} of {employeeCount} employees
              </span>

              <span>
                {months[month - 1]} {year}
              </span>
            </div>

          </div>

          {/* FOOTER NOTE */}
          <div className="monthly-report-note">
            <span>ⓘ</span>
            <p>
              Report figures are calculated from recorded attendance entries.
              Employees without attendance records are included with zero values.
            </p>
          </div>

          <footer className="monthly-page-footer">
            <span>© {today.getFullYear()} TechFlow ERP</span>
            <span>People Management · Attendance Reports</span>
          </footer>

        </section>
      </main>
    </div>
  );
}

export default AdminMonthlyReport;