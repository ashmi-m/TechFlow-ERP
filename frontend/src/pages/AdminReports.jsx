import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminReports.css";

const API_URL = "http://localhost:5000/api";

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("adminToken") ||
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("adminToken");

const getStoredUser = () => {
  try {
    return (
      JSON.parse(localStorage.getItem("user")) ||
      JSON.parse(localStorage.getItem("adminUser")) ||
      JSON.parse(sessionStorage.getItem("user")) ||
      JSON.parse(sessionStorage.getItem("adminUser")) ||
      {}
    );
  } catch {
    return {};
  }
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const isWithinDateRange = (dateValue, startDate, endDate) => {
  if (!startDate && !endDate) return true;
  if (!dateValue) return false;

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return false;

  if (startDate) {
    const start = new Date(`${startDate}T00:00:00`);
    if (date < start) return false;
  }

  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999`);
    if (date > end) return false;
  }

  return true;
};

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const formatHours = (value) =>
  `${(Number(value) || 0).toFixed(1)} hrs`;

const getPercentage = (value, total) =>
  total > 0 ? Math.round((value / total) * 100) : 0;

const groupBy = (items, getKey) => {
  return items.reduce((result, item) => {
    const key = getKey(item) || "Not specified";
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {});
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "NA";

function AdminReports() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [activeMenu, setActiveMenu] = useState("Reports");
  const [searchTerm, setSearchTerm] = useState("");

  const user = getStoredUser();
  const adminName = user.name || "Admin";

  useEffect(() => {
    fetchReportData();
    // Fetch once when the page loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchReportData = async () => {
    const token = getToken();

    if (!token) {
      setLoading(false);
      setErrors(["Admin authentication token not found. Please log in again."]);
      return;
    }

    setLoading(true);
    setErrors([]);

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const requests = [
      {
        label: "Employees",
        url: `${API_URL}/employees`,
      },
      {
        label: "Projects",
        url: `${API_URL}/projects`,
      },
      {
        label: "Tasks",
        url: `${API_URL}/tasks`,
      },
      {
        label: "Attendance",
        url: `${API_URL}/attendance/admin/all`,
      },
    ];

    const results = await Promise.allSettled(
      requests.map(async (request) => {
        const response = await fetch(request.url, {
          method: "GET",
          headers,
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || `${request.label} data could not be loaded`
          );
        }

        return { label: request.label, data };
      })
    );

    const failedRequests = [];

    results.forEach((result, index) => {
      const label = requests[index].label;

      if (result.status === "rejected") {
        failedRequests.push(
          `${label}: ${result.reason?.message || "Request failed"}`
        );
        return;
      }

      const data = result.value.data;

      if (label === "Employees") {
        const employeeList = Array.isArray(data)
          ? data
          : data.employees || data.data || [];

        setEmployees(safeArray(employeeList));
      }

      if (label === "Projects") {
        setProjects(safeArray(data.projects));
      }

      if (label === "Tasks") {
        setTasks(safeArray(data.tasks));
      }

      if (label === "Attendance") {
        setAttendance(safeArray(data.attendance));
      }
    });

    setErrors(failedRequests);
    setLoading(false);
  };

  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) =>
        isWithinDateRange(employee.joiningDate, startDate, endDate)
      ),
    [employees, startDate, endDate]
  );

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        isWithinDateRange(project.createdAt, startDate, endDate)
      ),
    [projects, startDate, endDate]
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) =>
        isWithinDateRange(task.createdAt, startDate, endDate)
      ),
    [tasks, startDate, endDate]
  );

  const filteredAttendance = useMemo(
    () =>
      attendance.filter((record) =>
        isWithinDateRange(record.date, startDate, endDate)
      ),
    [attendance, startDate, endDate]
  );

  // Employee analytics
  const employeeStats = useMemo(() => {
    const active = filteredEmployees.filter(
      (employee) => employee.status === "Active"
    ).length;

    const onLeave = filteredEmployees.filter(
      (employee) => employee.status === "On Leave"
    ).length;

    const inactive = filteredEmployees.filter(
      (employee) => employee.status === "Inactive"
    ).length;

    return {
      total: filteredEmployees.length,
      active,
      onLeave,
      inactive,
      departments: groupBy(
        filteredEmployees,
        (employee) => employee.department
      ),
      employmentTypes: groupBy(
        filteredEmployees,
        (employee) => employee.employmentType
      ),
      roles: groupBy(filteredEmployees, (employee) => employee.role),
    };
  }, [filteredEmployees]);

  // Project analytics
  const projectStats = useMemo(() => {
    const statuses = groupBy(
      filteredProjects,
      (project) => project.status
    );

    const priorities = groupBy(
      filteredProjects,
      (project) => project.priority
    );

    const averageProgress =
      filteredProjects.length > 0
        ? Math.round(
            filteredProjects.reduce(
              (total, project) =>
                total + (Number(project.progress) || 0),
              0
            ) / filteredProjects.length
          )
        : 0;

    const overdue = filteredProjects.filter((project) => {
      if (!project.deadline || project.status === "Completed") {
        return false;
      }

      const deadline = new Date(project.deadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return deadline < today;
    }).length;

    return {
      total: filteredProjects.length,
      statuses,
      priorities,
      averageProgress,
      overdue,
    };
  }, [filteredProjects]);

  // Task analytics
  const taskStats = useMemo(() => {
    const completed = filteredTasks.filter(
      (task) => task.status === "Completed"
    ).length;

    const inProgress = filteredTasks.filter(
      (task) => task.status === "In Progress"
    ).length;

    const todo = filteredTasks.filter(
      (task) => task.status === "To Do"
    ).length;

    const overdue = filteredTasks.filter((task) => {
      if (!task.dueDate || task.status === "Completed") {
        return false;
      }

      const dueDate = new Date(task.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return dueDate < today;
    }).length;

    return {
      total: filteredTasks.length,
      completed,
      inProgress,
      todo,
      overdue,
      completionRate: getPercentage(completed, filteredTasks.length),
      priorities: groupBy(filteredTasks, (task) => task.priority),
    };
  }, [filteredTasks]);

  // Attendance analytics
  const attendanceStats = useMemo(() => {
    const present = filteredAttendance.filter(
      (record) => record.status === "Present"
    ).length;

    const absent = filteredAttendance.filter(
      (record) => record.status === "Absent"
    ).length;

    const leave = filteredAttendance.filter(
      (record) => record.status === "Leave"
    ).length;

    const halfDay = filteredAttendance.filter(
      (record) => record.status === "Half Day"
    ).length;

    const totalHours = filteredAttendance.reduce(
      (total, record) => total + (Number(record.workingHours) || 0),
      0
    );

    return {
      total: filteredAttendance.length,
      present,
      absent,
      leave,
      halfDay,
      totalHours,
      averageHours:
        filteredAttendance.length > 0
          ? totalHours / filteredAttendance.length
          : 0,
    };
  }, [filteredAttendance]);

  const filteredTaskSearch = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return filteredTasks;

    return filteredTasks.filter((task) => {
      const taskName = task.taskName || "";
      const projectName = task.project?.projectName || "";
      const employeeName = task.assignedTo?.name || "";

      return (
        taskName.toLowerCase().includes(search) ||
        projectName.toLowerCase().includes(search) ||
        employeeName.toLowerCase().includes(search)
      );
    });
  }, [filteredTasks, searchTerm]);

  const resetFilters = () => {
    setStartDate("");
    setEndDate("");
    setSearchTerm("");
  };

  const goToSection = (label) => {
    setActiveMenu(label);

    const routes = {
      Dashboard: "/dashboard",
      Employees: "/employees",
      Attendance: "/attendance",
      Departments: "/departments",
      Projects: "/projects",
      Reports: "/reports",
      "Monthly Report": "/attendance/monthly-report",
    };

    if (routes[label]) {
      navigate(routes[label]);
    }
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to sign out?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, sign out",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#08785B",
    });

    if (!result.isConfirmed) return;

    [
      "token",
      "user",
      "adminToken",
      "adminUser",
    ].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    navigate("/");
  };

  const exportCSV = () => {
    const rows = [
      ["TECHFLOW ERP - ADMIN REPORTS"],
      ["Generated At", new Date().toLocaleString()],
      ["Start Date", startDate || "All time"],
      ["End Date", endDate || "All time"],
      [],
      ["COMPANY OVERVIEW"],
      ["Total Employees", employeeStats.total],
      ["Active Employees", employeeStats.active],
      ["Employees On Leave", employeeStats.onLeave],
      ["Inactive Employees", employeeStats.inactive],
      ["Total Projects", projectStats.total],
      ["Average Project Progress", `${projectStats.averageProgress}%`],
      ["Total Tasks", taskStats.total],
      ["Completed Tasks", taskStats.completed],
      ["In Progress Tasks", taskStats.inProgress],
      ["To Do Tasks", taskStats.todo],
      ["Overdue Tasks", taskStats.overdue],
      [],
      ["ATTENDANCE ANALYTICS"],
      ["Total Attendance Records", attendanceStats.total],
      ["Present", attendanceStats.present],
      ["Absent", attendanceStats.absent],
      ["Leave", attendanceStats.leave],
      ["Half Day", attendanceStats.halfDay],
      ["Total Working Hours", attendanceStats.totalHours.toFixed(2)],
      [],
      ["EMPLOYEE DETAILS"],
      ["Employee ID", "Name", "Department", "Designation", "Status", "Employment Type"],
      ...filteredEmployees.map((employee) => [
        employee.employeeId || "",
        employee.name || "",
        employee.department || "",
        employee.designation || "",
        employee.status || "",
        employee.employmentType || "",
      ]),
      [],
      ["PROJECT DETAILS"],
      ["Project Code", "Project Name", "Status", "Priority", "Progress", "Deadline"],
      ...filteredProjects.map((project) => [
        project.projectCode || "",
        project.projectName || "",
        project.status || "",
        project.priority || "",
        `${Number(project.progress) || 0}%`,
        project.deadline
          ? new Date(project.deadline).toLocaleDateString()
          : "",
      ]),
      [],
      ["TASK DETAILS"],
      ["Task Name", "Project", "Assigned To", "Status", "Priority", "Due Date"],
      ...filteredTasks.map((task) => [
        task.taskName || "",
        task.project?.projectName || "",
        task.assignedTo?.name || "",
        task.status || "",
        task.priority || "",
        task.dueDate
          ? new Date(task.dueDate).toLocaleDateString()
          : "",
      ]),
      [],
      ["ATTENDANCE DETAILS"],
      ["Employee", "Employee ID", "Date", "Status", "Working Hours"],
      ...filteredAttendance.map((record) => [
        record.employee?.name || "",
        record.employee?.employeeId || "",
        record.date ? new Date(record.date).toLocaleDateString() : "",
        record.status || "",
        Number(record.workingHours) || 0,
      ]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell ?? "").replace(/"/g, '""');
            return `"${value}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `TechFlow_Admin_Report_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderBarList = (data, colorClass = "") => {
    const entries = Object.entries(data || {}).sort(
      (a, b) => b[1] - a[1]
    );
    const maxValue = Math.max(...entries.map((item) => item[1]), 1);

    if (!entries.length) {
      return <p className="report-empty">No data available</p>;
    }

    return (
      <div className="report-bar-list">
        {entries.map(([label, value]) => (
          <div className="report-bar-item" key={label}>
            <div className="report-bar-heading">
              <span>{label}</span>
              <strong>{formatNumber(value)}</strong>
            </div>

            <div className="report-bar-track">
              <div
                className={`report-bar-fill ${colorClass}`}
                style={{
                  width: `${(value / maxValue) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderStatusRow = (label, value, total, colorClass) => (
    <div className="report-status-row" key={label}>
      <div className="report-status-info">
        <span className={`report-status-dot ${colorClass}`} />
        <span>{label}</span>
      </div>

      <div className="report-status-value">
        <strong>{formatNumber(value)}</strong>
        <span>{getPercentage(value, total)}%</span>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="admin-reports-loading">
        <div className="report-loader" />
        <h3>Preparing your reports</h3>
        <p>Collecting company analytics...</p>
      </div>
    );
  }

  return (
    <div className="admin-layout reports-layout">
      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-symbol">T</div>
          <div>
            <h2>TechFlow</h2>
            <span>ENTERPRISE</span>
          </div>
        </div>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <nav className="admin-navigation">
          {[
            { label: "Dashboard", icon: "⌂" },
            { label: "Employees", icon: "♙" },
            { label: "Attendance", icon: "◷" },
            { label: "Monthly Report", icon: "▤" },
            { label: "Departments", icon: "▦" },
            { label: "Projects", icon: "▧" },
            { label: "Reports", icon: "▥" },
          ].map((item) => (
            <button
              type="button"
              key={item.label}
              className={
                activeMenu === item.label ? "active" : ""
              }
              onClick={() => goToSection(item.label)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              {item.label}
              {activeMenu === item.label && (
                <span className="admin-active-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-help">
            <div className="admin-help-icon">✦</div>
            <div>
              <h4>Need assistance?</h4>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main reports-main">
        <header className="reports-topbar">
          <div>
            <p className="reports-eyebrow">ADMIN WORKSPACE</p>
            <h1>Reports & Analytics</h1>
            <p className="reports-subtitle">
              Get a clear overview of your company's performance.
            </p>
          </div>

          <div className="reports-user">
            <div className="reports-user-avatar">
              {getInitials(adminName)}
            </div>
            <div>
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        {/* API ERRORS */}
        {errors.length > 0 && (
          <div className="reports-error">
            <div>
              <strong>Some report data could not be loaded.</strong>
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>

            <button type="button" onClick={fetchReportData}>
              Retry
            </button>
          </div>
        )}

        {/* FILTERS */}
        <section className="reports-filter-card">
          <div className="reports-filter-heading">
            <div>
              <span className="reports-section-kicker">REPORT CONTROLS</span>
              <h2>Filter your reports</h2>
            </div>

            <button
              type="button"
              className="reports-reset-button"
              onClick={resetFilters}
            >
              Reset filters
            </button>
          </div>

          <div className="reports-filter-controls">
            <label>
              <span>From date</span>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>

            <label>
              <span>To date</span>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>

            <button
              type="button"
              className="reports-export-button"
              onClick={exportCSV}
            >
              <span>⇩</span> Export CSV
            </button>
          </div>

          <p className="reports-filter-note">
            Date filters use joining date for employees, creation date for
            projects and tasks, and attendance date for attendance records.
          </p>
        </section>

        {/* OVERVIEW */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-section-kicker">AT A GLANCE</span>
              <h2>Company Overview</h2>
              <p>Your key company metrics in one place.</p>
            </div>
          </div>

          <div className="reports-overview-grid">
            <div className="report-metric-card">
              <div className="report-metric-top">
                <span className="report-metric-icon green">♙</span>
                <span className="report-metric-label">PEOPLE</span>
              </div>
              <h3>{formatNumber(employeeStats.total)}</h3>
              <p>Total employees</p>
              <div className="report-metric-foot">
                <span>{employeeStats.active} active</span>
                <span>{employeeStats.inactive} inactive</span>
              </div>
            </div>

            <div className="report-metric-card">
              <div className="report-metric-top">
                <span className="report-metric-icon sage">▧</span>
                <span className="report-metric-label">PROJECTS</span>
              </div>
              <h3>{formatNumber(projectStats.total)}</h3>
              <p>Total projects</p>
              <div className="report-metric-foot">
                <span>{projectStats.averageProgress}% avg. progress</span>
                <span>{projectStats.overdue} overdue</span>
              </div>
            </div>

            <div className="report-metric-card">
              <div className="report-metric-top">
                <span className="report-metric-icon amber">✓</span>
                <span className="report-metric-label">TASKS</span>
              </div>
              <h3>{formatNumber(taskStats.total)}</h3>
              <p>Total tasks</p>
              <div className="report-metric-foot">
                <span>{taskStats.completed} completed</span>
                <span>{taskStats.overdue} overdue</span>
              </div>
            </div>

            <div className="report-metric-card">
              <div className="report-metric-top">
                <span className="report-metric-icon lavender">◷</span>
                <span className="report-metric-label">ATTENDANCE</span>
              </div>
              <h3>{formatNumber(attendanceStats.total)}</h3>
              <p>Attendance records</p>
              <div className="report-metric-foot">
                <span>{attendanceStats.present} present</span>
                <span>{formatHours(attendanceStats.totalHours)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* EMPLOYEE ANALYTICS */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-section-kicker">PEOPLE INSIGHTS</span>
              <h2>Employee Analytics</h2>
              <p>Understand your workforce composition.</p>
            </div>
          </div>

          <div className="reports-two-column">
            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Employee Status</h3>
                  <p>Current status of filtered employee records.</p>
                </div>
                <span className="report-panel-icon">♙</span>
              </div>

              <div className="report-status-list">
                {renderStatusRow(
                  "Active",
                  employeeStats.active,
                  employeeStats.total,
                  "status-green"
                )}
                {renderStatusRow(
                  "On Leave",
                  employeeStats.onLeave,
                  employeeStats.total,
                  "status-amber"
                )}
                {renderStatusRow(
                  "Inactive",
                  employeeStats.inactive,
                  employeeStats.total,
                  "status-grey"
                )}
              </div>

              <div className="report-total-line">
                <span>Total employees</span>
                <strong>{formatNumber(employeeStats.total)}</strong>
              </div>
            </div>

            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Department Distribution</h3>
                  <p>Employees grouped by department.</p>
                </div>
                <span className="report-panel-icon">▦</span>
              </div>

              {renderBarList(employeeStats.departments, "bar-green")}
            </div>

            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Employment Type</h3>
                  <p>Workforce by employment category.</p>
                </div>
                <span className="report-panel-icon">◫</span>
              </div>

              {renderBarList(employeeStats.employmentTypes, "bar-sage")}
            </div>

            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Role Distribution</h3>
                  <p>Employee records grouped by role.</p>
                </div>
                <span className="report-panel-icon">◎</span>
              </div>

              {renderBarList(employeeStats.roles, "bar-dark")}
            </div>
          </div>
        </section>

        {/* ATTENDANCE ANALYTICS */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-section-kicker">WORKFORCE ACTIVITY</span>
              <h2>Attendance Analytics</h2>
              <p>Attendance records within the selected date range.</p>
            </div>
          </div>

          <div className="reports-attendance-grid">
            {[
              {
                label: "Present",
                value: attendanceStats.present,
                className: "attendance-present",
              },
              {
                label: "Absent",
                value: attendanceStats.absent,
                className: "attendance-absent",
              },
              {
                label: "Leave",
                value: attendanceStats.leave,
                className: "attendance-leave",
              },
              {
                label: "Half Day",
                value: attendanceStats.halfDay,
                className: "attendance-half",
              },
            ].map((item) => (
              <div className="report-attendance-card" key={item.label}>
                <span className={`attendance-indicator ${item.className}`} />
                <span>{item.label}</span>
                <strong>{formatNumber(item.value)}</strong>
                <small>
                  {getPercentage(item.value, attendanceStats.total)}% of records
                </small>
              </div>
            ))}
          </div>

          <div className="report-panel attendance-summary-panel">
            <div className="report-panel-heading">
              <div>
                <h3>Working Hours Summary</h3>
                <p>Hours recorded in the selected date range.</p>
              </div>
              <span className="report-panel-icon">◷</span>
            </div>

            <div className="attendance-hours-grid">
              <div>
                <span>Total working hours</span>
                <strong>{formatHours(attendanceStats.totalHours)}</strong>
              </div>
              <div>
                <span>Average hours per record</span>
                <strong>{formatHours(attendanceStats.averageHours)}</strong>
              </div>
              <div>
                <span>Total attendance records</span>
                <strong>{formatNumber(attendanceStats.total)}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* PROJECT ANALYTICS */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-section-kicker">DELIVERY INSIGHTS</span>
              <h2>Project Analytics</h2>
              <p>Monitor project status, priorities and progress.</p>
            </div>
          </div>

          <div className="reports-two-column">
            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Project Status</h3>
                  <p>Projects grouped by their current status.</p>
                </div>
                <span className="report-panel-icon">▧</span>
              </div>

              {renderBarList(projectStats.statuses, "bar-green")}

              <div className="report-total-line">
                <span>Total projects</span>
                <strong>{formatNumber(projectStats.total)}</strong>
              </div>
            </div>

            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Project Priority</h3>
                  <p>Distribution by project priority.</p>
                </div>
                <span className="report-panel-icon">⚑</span>
              </div>

              {renderBarList(projectStats.priorities, "bar-amber")}
            </div>
          </div>

          <div className="report-panel project-progress-panel">
            <div className="report-panel-heading">
              <div>
                <h3>Average Project Progress</h3>
                <p>Average progress across filtered projects.</p>
              </div>
              <strong className="report-progress-number">
                {projectStats.averageProgress}%
              </strong>
            </div>

            <div className="report-progress-track">
              <div
                className="report-progress-fill"
                style={{ width: `${projectStats.averageProgress}%` }}
              />
            </div>

            <div className="report-total-line">
              <span>{projectStats.overdue} overdue projects</span>
              <span>{projectStats.total} projects analysed</span>
            </div>
          </div>
        </section>

        {/* TASK ANALYTICS */}
        <section className="reports-section">
          <div className="reports-section-heading">
            <div>
              <span className="reports-section-kicker">PRODUCTIVITY INSIGHTS</span>
              <h2>Task Analytics</h2>
              <p>Track task completion and team workload.</p>
            </div>
          </div>

          <div className="reports-two-column">
            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Task Status</h3>
                  <p>Current task distribution.</p>
                </div>
                <span className="report-panel-icon">✓</span>
              </div>

              <div className="report-status-list">
                {renderStatusRow(
                  "Completed",
                  taskStats.completed,
                  taskStats.total,
                  "status-green"
                )}
                {renderStatusRow(
                  "In Progress",
                  taskStats.inProgress,
                  taskStats.total,
                  "status-amber"
                )}
                {renderStatusRow(
                  "To Do",
                  taskStats.todo,
                  taskStats.total,
                  "status-grey"
                )}
                {renderStatusRow(
                  "Overdue",
                  taskStats.overdue,
                  taskStats.total,
                  "status-red"
                )}
              </div>

              <div className="report-total-line">
                <span>Total tasks</span>
                <strong>{formatNumber(taskStats.total)}</strong>
              </div>
            </div>

            <div className="report-panel">
              <div className="report-panel-heading">
                <div>
                  <h3>Task Priority</h3>
                  <p>Tasks grouped by priority level.</p>
                </div>
                <span className="report-panel-icon">⚑</span>
              </div>

              {renderBarList(taskStats.priorities, "bar-amber")}
            </div>
          </div>

          <div className="report-panel task-completion-panel">
            <div className="report-panel-heading">
              <div>
                <h3>Task Completion Rate</h3>
                <p>Completed tasks compared with all filtered tasks.</p>
              </div>
              <strong className="report-progress-number">
                {taskStats.completionRate}%
              </strong>
            </div>

            <div className="report-progress-track">
              <div
                className="report-progress-fill"
                style={{ width: `${taskStats.completionRate}%` }}
              />
            </div>

            <div className="report-total-line">
              <span>{taskStats.completed} completed</span>
              <span>{taskStats.total - taskStats.completed} remaining</span>
            </div>
          </div>

          <div className="report-panel task-table-panel">
            <div className="report-panel-heading task-table-heading">
              <div>
                <h3>Task Details</h3>
                <p>Search tasks by name, project or assigned employee.</p>
              </div>

              <input
                type="search"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <div className="reports-table-wrapper">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Project</th>
                    <th>Assigned To</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTaskSearch.length > 0 ? (
                    filteredTaskSearch.slice(0, 10).map((task) => (
                      <tr key={task._id}>
                        <td>
                          <strong>{task.taskName}</strong>
                        </td>
                        <td>{task.project?.projectName || "—"}</td>
                        <td>{task.assignedTo?.name || "—"}</td>
                        <td>
                          <span
                            className={`report-pill ${
                              task.status === "Completed"
                                ? "pill-completed"
                                : task.status === "In Progress"
                                ? "pill-progress"
                                : "pill-todo"
                            }`}
                          >
                            {task.status}
                          </span>
                        </td>
                        <td>{task.priority || "—"}</td>
                        <td>
                          {task.dueDate
                            ? new Date(task.dueDate).toLocaleDateString()
                            : "—"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="reports-table-empty">
                        No matching tasks found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredTaskSearch.length > 10 && (
              <p className="reports-table-note">
                Showing 10 of {filteredTaskSearch.length} matching tasks.
                Export CSV to view all records.
              </p>
            )}
          </div>
        </section>

        <footer className="reports-footer">
          <span>TechFlow ERP · Enterprise Analytics</span>
          <span>Reports are based on the data currently available in your database.</span>
        </footer>
      </main>
    </div>
  );
}

export default AdminReports;