
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const API_BASE = "http://localhost:5000/api";

const menuItems = [
  ["⌂", "Dashboard"],
  ["♙", "Employees"],
  ["◷", "Attendance"],
  ["▦", "Departments"],
  ["▱", "Projects"],
  ["♧", "Project Managers"],
  ["▥", "Reports"],
  ["⚙", "Settings"],
];

function Icon({ children }) {
  return (
    <span className="icon" aria-hidden="true">
      {children}
    </span>
  );
}

function SectionTitle({ icon, children, action }) {
  return (
    <div className="section-title">
      <div className="section-title-left">
        <span className="section-icon">{icon}</span>
        <h2>{children}</h2>
      </div>

      {action && (
        <button
          className="text-action"
          type="button"
          onClick={action.onClick}
        >
          {action.label} <span>→</span>
        </button>
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const safeStatus = status || "Planning";
  const className = safeStatus.toLowerCase().replaceAll(" ", "-");

  return (
    <span className={`status-pill ${className}`}>
      {safeStatus}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not set";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getProjectColor(status) {
  switch (status) {
    case "Completed":
      return "green";
    case "On Hold":
      return "orange";
    case "Planning":
      return "teal";
    case "In Progress":
      return "blue";
    default:
      return "teal";
  }
}

function getInitials(name) {
  if (!name) return "NA";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [projectPage, setProjectPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [employeeError, setEmployeeError] = useState("");
  const [projectError, setProjectError] = useState("");

  const user = useMemo(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") ||
          sessionStorage.getItem("user") ||
          "{}"
      );
    } catch {
      return {};
    }
  }, []);

  // Fetch employees and projects from the backend.
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboardData = async () => {
      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        setEmployeeError("Authentication token not found. Please log in again.");
        setProjectError("Authentication token not found. Please log in again.");
        setLoadingEmployees(false);
        setLoadingProjects(false);
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const fetchEmployees = async () => {
        try {
          const response = await fetch(`${API_BASE}/employees`, {
            headers,
            signal: controller.signal,
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load employees.");
          }

          setEmployees(Array.isArray(data.employees) ? data.employees : []);
          setEmployeeError("");
        } catch (error) {
          if (error.name !== "AbortError") {
            setEmployeeError(error.message || "Unable to load employees.");
          }
        } finally {
          if (!controller.signal.aborted) {
            setLoadingEmployees(false);
          }
        }
      };

      const fetchProjects = async () => {
        try {
          const response = await fetch(`${API_BASE}/projects`, {
            headers,
            signal: controller.signal,
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load projects.");
          }

          setProjects(Array.isArray(data.projects) ? data.projects : []);
          setProjectError("");
        } catch (error) {
          if (error.name !== "AbortError") {
            setProjectError(error.message || "Unable to load projects.");
          }
        } finally {
          if (!controller.signal.aborted) {
            setLoadingProjects(false);
          }
        }
      };

      await Promise.all([fetchEmployees(), fetchProjects()]);
    };

    fetchDashboardData();

    return () => controller.abort();
  }, []);

  // Employee statistics.
  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (employee) => employee.status === "Active"
  ).length;

  const onLeaveEmployees = employees.filter(
    (employee) => employee.status === "On Leave"
  ).length;

  const inactiveEmployees = employees.filter(
    (employee) => employee.status === "Inactive"
  ).length;

  // Project statistics.
  const totalProjects = projects.length;

  const activeProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const planningProjects = projects.filter(
    (project) => project.status === "Planning"
  ).length;

  const onHoldProjects = projects.filter(
    (project) => project.status === "On Hold"
  ).length;

  const averageProgress = totalProjects
    ? Math.round(
        projects.reduce(
          (total, project) => total + (Number(project.progress) || 0),
          0
        ) / totalProjects
      )
    : 0;

  const getPercentage = (value, total) => {
    return total ? Math.round((value / total) * 100) : 0;
  };

  const completedPercentage = getPercentage(
    completedProjects,
    totalProjects
  );

  const activePercentage = getPercentage(activeProjects, totalProjects);

  const planningPercentage = getPercentage(
    planningProjects,
    totalProjects
  );

  const onHoldPercentage = getPercentage(onHoldProjects, totalProjects);

  // Search projects using actual database records.
  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...projects]
      .filter((project) => {
        const managerName =
          typeof project.projectManager === "object"
            ? project.projectManager?.name || ""
            : "";

        return (
          !query ||
          [
            project.projectName,
            project.projectCode,
            managerName,
            project.status,
            project.priority,
          ].some((value) =>
            String(value || "").toLowerCase().includes(query)
          )
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
  }, [projects, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / pageSize)
  );

  const safePage = Math.min(projectPage, totalPages);

  const visibleProjects = filteredProjects.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Department-wise employee statistics.
  const departmentStats = useMemo(() => {
    const counts = {};

    employees.forEach((employee) => {
      const department =
        employee.department?.trim() || "Unassigned";

      counts[department] = (counts[department] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [employees]);

  const departmentColors = [
    "#477F72",
    "#8B83A9",
    "#A6B78A",
    "#D1A36F",
    "#9AA49B",
    "#6C91A2",
  ];

  const departmentGradient = useMemo(() => {
    if (!totalEmployees || !departmentStats.length) {
      return "conic-gradient(#E9E5D9 0% 100%)";
    }

    let currentPercentage = 0;

    const gradientParts = departmentStats.map((department, index) => {
      const start = currentPercentage;
      currentPercentage += (department.count / totalEmployees) * 100;

      return `${departmentColors[index % departmentColors.length]} ${start}% ${currentPercentage}%`;
    });

    return `conic-gradient(${gradientParts.join(", ")})`;
  }, [departmentStats, totalEmployees]);

  // Recent project activity is derived from actual project timestamps.
  const activities = useMemo(() => {
    return [...projects]
      .filter((project) => project.updatedAt || project.createdAt)
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt) -
          new Date(a.updatedAt || a.createdAt)
      )
      .slice(0, 5)
      .map((project) => {
        const created = project.createdAt === project.updatedAt;

        return {
          icon: created ? "+" : "↗",
          tone: created ? "mint" : "sky",
          title: created ? "Project created" : "Project updated",
          detail: `${project.projectName} • ${project.status}`,
          time: formatDate(project.updatedAt || project.createdAt),
        };
      });
  }, [projects]);

  // Upcoming deadlines are derived from actual project deadlines.
  const deadlines = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return [...projects]
      .filter((project) => {
        if (!project.deadline || project.status === "Completed") {
          return false;
        }

        const deadline = new Date(project.deadline);
        deadline.setHours(0, 0, 0, 0);

        return !Number.isNaN(deadline.getTime());
      })
      .sort(
        (a, b) =>
          new Date(a.deadline) - new Date(b.deadline)
      )
      .slice(0, 4)
      .map((project) => {
        const deadline = new Date(project.deadline);
        deadline.setHours(0, 0, 0, 0);

        const isOverdue = deadline < today;

        return {
          title: project.projectName,
          detail: project.projectCode || "Project deadline",
          date: formatDate(project.deadline),
          priority: project.priority || "Medium",
          tone: isOverdue ? "orange" : getProjectColor(project.status),
          isOverdue,
        };
      });
  }, [projects]);

 


function goToSection(label) {
  setActiveMenu(label);
  setNotice("");

  // if (label === "Project Managers") {
  //   navigate("/");
  //   return;
  // }

  const routes = {
    Dashboard: "/dashboard",
    Employees: "/employees",
    Attendance: "/attendance",
    Departments: "/departments",
    Projects: "/projects",
    "Project Managers": "/project-managers",
    Reports: "/reports",
  };

  if (routes[label]) {
    navigate(routes[label]);
    return;
  }

  setNotice(`${label} page is not connected yet.`);
}


  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.assign("/");
  }

 function showAllProjects() {
  navigate("/projects");
}

  const todayText = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="admin-layout">
      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="brand">
          <div className="brand-mark">TF</div>

          <div>
            <strong>TechFlow ERP</strong>
            <small>Manage • Build • Grow</small>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {menuItems.map(([icon, label]) => (
            <button
              key={label}
              type="button"
              className={`nav-item ${
                activeMenu === label ? "active" : ""
              }`}
              onClick={() => goToSection(label)}
            >
              <Icon>{icon}</Icon>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="logout-button"
            type="button"
            onClick={logout}
          >
            <Icon>⇥</Icon>
            <span>Logout</span>
          </button>

          <div className="sidebar-promo">
            <div className="promo-mark">◆</div>
            <strong>Better Teams</strong>
            <span>Build Better Products</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">
        {/* TOPBAR */}
        <header className="topbar">
          <label className="search-box">
            <span>⌕</span>

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setProjectPage(1);
              }}
              placeholder="Search projects, managers..."
              aria-label="Search projects"
            />

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setProjectPage(1);
                }}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <div className="topbar-actions">
            <button
              className="notification-button"
              type="button"
              aria-label="Dashboard status"
              onClick={() =>
                setNotice(
                  "Your dashboard displays the latest data retrieved from your database."
                )
              }
            >
              ♧
              <span className="notification-dot">✓</span>
            </button>

            <div className="profile-wrap">
              <button
                className="profile-button"
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
              >
                <span className="avatar">
                  {getInitials(user.name || "Admin").slice(0, 1)}
                </span>

                <span className="profile-copy">
                  <strong>{user.name || "Admin"}</strong>
                  <small>{user.role || "Administrator"}</small>
                </span>

                <span className="chevron">⌄</span>
              </button>

              {profileOpen && (
                <div className="profile-menu">
                  <strong>
                    {user.email || "Administrator"}
                  </strong>

                  <button type="button" onClick={logout}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* DASHBOARD */}
        <div className="dashboard-content">
          {notice && (
            <div className="notice-banner" role="status">
              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          )}

          {(employeeError || projectError) && (
            <div className="notice-banner" role="alert">
              <span>
                {employeeError && `Employee data: ${employeeError}`}
                {employeeError && projectError && " | "}
                {projectError && `Project data: ${projectError}`}
              </span>
            </div>
          )}

          {/* WELCOME */}
          <section className="welcome-row">
            <div>
              <h1>
                Welcome back, {user.name || "Admin"}!
                <span className="wave"> 👋</span>
              </h1>

              <p>
                Here's what's happening with your company today.
              </p>
            </div>

            <div className="date-chip">
              <span>▦</span>
              {todayText}
            </div>
          </section>

          {/* STATISTICS */}
          <section
            className="stats-grid"
            aria-label="Company statistics"
          >
            <article className="stat-card">
              <div className="stat-icon blue-bg">♟</div>
              <span className="stat-arrow blue-text">→</span>
              <p>Total Employees</p>

              <strong className="stat-number">
                {loadingEmployees ? "..." : totalEmployees}
              </strong>

              <small className="stat-change">
                <span>
                  {loadingEmployees
                    ? "Loading employee data"
                    : `${activeEmployees} active employees`}
                </span>
              </small>
            </article>

            <article className="stat-card">
              <div className="stat-icon purple-bg">▰</div>
              <span className="stat-arrow purple-text">→</span>
              <p>Total Projects</p>

              <strong className="stat-number">
                {loadingProjects ? "..." : totalProjects}
              </strong>

              <small className="stat-change">
                <span>All registered projects</span>
              </small>
            </article>

            <article className="stat-card">
              <div className="stat-icon teal-bg">◉</div>
              <span className="stat-arrow teal-text">→</span>
              <p>Active Projects</p>

              <strong className="stat-number">
                {loadingProjects ? "..." : activeProjects}
              </strong>

              <small className="stat-change">
                <span>Currently in progress</span>
              </small>
            </article>

            <article className="stat-card">
              <div className="stat-icon orange-bg">✓</div>
              <span className="stat-arrow orange-text">→</span>
              <p>Completed Projects</p>

              <strong className="stat-number">
                {loadingProjects ? "..." : completedProjects}
              </strong>

              <small className="stat-change">
                <span>
                  {loadingProjects
                    ? "Loading project data"
                    : `${completedPercentage}% of all projects`}
                </span>
              </small>
            </article>
          </section>

          {/* MIDDLE SECTION */}
          <section className="middle-grid">
            {/* PROJECT PROGRESS */}
            <article className="panel progress-panel">
              <SectionTitle
                icon="▥"
                action={{
                  label: "View all",
                  onClick: () => goToSection("Projects"),
                }}
              >
                Project Progress
              </SectionTitle>

              <div className="progress-content">
                <div className="donut-wrap">
                  <div
                    className="progress-donut"
                    style={{
                      background: loadingProjects
                        ? undefined
                        : `conic-gradient(
                            #477F72 0% ${completedPercentage}%,
                            #6C91A2 ${completedPercentage}% ${completedPercentage + activePercentage}%,
                            #D1A36F ${completedPercentage + activePercentage}% ${completedPercentage + activePercentage + onHoldPercentage}%,
                            #B6C0B6 ${completedPercentage + activePercentage + onHoldPercentage}% 100%
                          )`,
                    }}
                  >
                    <div>
                      <strong>
                        {loadingProjects ? "..." : `${averageProgress}%`}
                      </strong>
                      <span>Average Progress</span>
                    </div>
                  </div>
                </div>

                <div className="progress-legend">
                  <div>
                    <i className="legend-dot green-dot" />
                    <span>Completed</span>
                    <strong>
                      {loadingProjects ? "..." : completedProjects}
                      <small>{completedPercentage}%</small>
                    </strong>
                  </div>

                  <div>
                    <i className="legend-dot blue-dot" />
                    <span>In Progress</span>
                    <strong>
                      {loadingProjects ? "..." : activeProjects}
                      <small>{activePercentage}%</small>
                    </strong>
                  </div>

                  <div>
                    <i className="legend-dot orange-dot" />
                    <span>On Hold</span>
                    <strong>
                      {loadingProjects ? "..." : onHoldProjects}
                      <small>{onHoldPercentage}%</small>
                    </strong>
                  </div>

                  <div>
                    <i className="legend-dot gray-dot" />
                    <span>Planning</span>
                    <strong>
                      {loadingProjects ? "..." : planningProjects}
                      <small>{planningPercentage}%</small>
                    </strong>
                  </div>
                </div>
              </div>
            </article>

            {/* RECENT PROJECT ACTIVITY */}
            <article className="panel activity-panel">
              <SectionTitle
                icon="◷"
                action={{
                  label: "View all",
                  onClick: () => goToSection("Projects"),
                }}
              >
                Recent Project Updates
              </SectionTitle>

              <div className="activity-list">
                {loadingProjects ? (
                  <div className="empty-state">
                    Loading project updates...
                  </div>
                ) : activities.length > 0 ? (
                  activities.map((item, index) => (
                    <div className="activity-item" key={`${item.title}-${index}`}>
                      <span className={`activity-icon ${item.tone}`}>
                        {item.icon}
                      </span>

                      <div className="activity-copy">
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                      </div>

                      <small>{item.time}</small>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    No project activity available yet.
                  </div>
                )}
              </div>
            </article>

            {/* DEADLINES */}
            <article className="panel deadlines-panel">
              <SectionTitle
                icon="▣"
                action={{
                  label: "View all",
                  onClick: () => goToSection("Projects"),
                }}
              >
                Upcoming Deadlines
              </SectionTitle>

              <div className="deadline-list">
                {loadingProjects ? (
                  <div className="empty-state">
                    Loading deadlines...
                  </div>
                ) : deadlines.length > 0 ? (
                  deadlines.map((item, index) => (
                    <div
                      className="deadline-item"
                      key={`${item.title}-${index}`}
                    >
                      <i className={`deadline-dot ${item.tone}`} />

                      <div className="deadline-copy">
                        <strong>{item.title}</strong>
                        <span>{item.detail}</span>
                      </div>

                      <div className="deadline-meta">
                        <small>{item.date}</small>

                        <span
                          className={`priority ${item.priority.toLowerCase()}`}
                        >
                          {item.isOverdue ? "Overdue" : item.priority}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    No upcoming project deadlines.
                  </div>
                )}
              </div>
            </article>
          </section>

          {/* BOTTOM SECTION */}
          <section className="bottom-grid">
            {/* RECENT PROJECTS */}
            <article
              className="panel projects-panel"
              id="recent-projects"
            >
              <SectionTitle
                icon="▱"
                action={{
                  label: "View all",
                  onClick: showAllProjects,
                }}
              >
                Recent Projects
              </SectionTitle>

              <div className="table-scroll">
                <table className="projects-table">
                  <thead>
                    <tr>
                      <th>Project Name</th>
                      <th>Manager</th>
                      <th>Deadline</th>
                      <th>Status</th>
                      <th>Progress</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loadingProjects ? (
                      <tr>
                        <td className="empty-state" colSpan="5">
                          Loading projects from database...
                        </td>
                      </tr>
                    ) : visibleProjects.length > 0 ? (
                      visibleProjects.map((project) => {
                        const manager =
                          typeof project.projectManager === "object"
                            ? project.projectManager?.name || "Not assigned"
                            : "Not assigned";

                        const color = getProjectColor(project.status);
                        const progress = Math.min(
                          100,
                          Math.max(0, Number(project.progress) || 0)
                        );

                        return (
                          <tr key={project._id}>
                            <td>
                              <span className={`project-symbol ${color}`}>
                                {(project.projectName || "P").slice(0, 1)}
                              </span>

                              <strong className="project-name">
                                {project.projectName}
                              </strong>
                            </td>

                            <td>
                              <span className="manager-avatar">
                                {getInitials(manager).slice(0, 1)}
                              </span>

                              {manager}
                            </td>

                            <td>{formatDate(project.deadline)}</td>

                            <td>
                              <StatusPill status={project.status} />
                            </td>

                            <td>
                              <div className="table-progress">
                                <div className="table-progress-track">
                                  <span
                                    className={color}
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>

                                <small>{progress}%</small>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="empty-state" colSpan="5">
                          {search
                            ? `No projects match "${search}".`
                            : "No projects have been created yet."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="pagination-bar">
                <span>
                  Showing{" "}
                  <strong>
                    {filteredProjects.length
                      ? (safePage - 1) * pageSize + 1
                      : 0}
                    –
                    {Math.min(
                      safePage * pageSize,
                      filteredProjects.length
                    )}
                  </strong>{" "}
                  of <strong>{filteredProjects.length}</strong> projects
                </span>

                <div className="pagination-controls">
                  <label className="page-size-label">
                    Rows

                    <select
                      value={pageSize}
                      onChange={(event) => {
                        setPageSize(Number(event.target.value));
                        setProjectPage(1);
                      }}
                      aria-label="Rows per page"
                    >
                      <option value="4">4</option>
                      <option value="5">5</option>
                      <option value="8">8</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    className="page-button"
                    disabled={safePage <= 1}
                    onClick={() => setProjectPage(safePage - 1)}
                    aria-label="Previous page"
                  >
                    ‹
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  ).map((page) => (
                    <button
                      type="button"
                      key={page}
                      className={`page-button ${
                        safePage === page ? "selected" : ""
                      }`}
                      onClick={() => setProjectPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="page-button"
                    disabled={safePage >= totalPages}
                    onClick={() => setProjectPage(safePage + 1)}
                    aria-label="Next page"
                  >
                    ›
                  </button>
                </div>
              </div>
            </article>

            {/* EMPLOYEE OVERVIEW */}
            <article className="panel employee-panel">
              <SectionTitle
                icon="♟"
                action={{
                  label: "View all",
                  onClick: () => goToSection("Employees"),
                }}
              >
                Employee Overview
              </SectionTitle>

              <div className="employee-chart-row">
                <div
                  className="employee-donut"
                  style={{
                    background: loadingEmployees
                      ? undefined
                      : departmentGradient,
                  }}
                >
                  <div>
                    <strong>
                      {loadingEmployees ? "..." : totalEmployees}
                    </strong>
                    <span>Total Employees</span>
                  </div>
                </div>

                <div className="department-legend">
                  {loadingEmployees ? (
                    <div className="empty-state">
                      Loading departments...
                    </div>
                  ) : departmentStats.length > 0 ? (
                    departmentStats.slice(0, 5).map((department, index) => (
                      <div key={department.name}>
                        <i
                          className="legend-dot"
                          style={{
                            background:
                              departmentColors[
                                index % departmentColors.length
                              ],
                          }}
                        />

                        <span>{department.name}</span>
                        <strong>{department.count}</strong>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">
                      No department data available.
                    </div>
                  )}
                </div>
              </div>

              <div className="employee-statuses">
                <div className="employee-status active-status">
                  <span>✓</span>
                  <small>Active</small>
                  <strong>
                    {loadingEmployees ? "..." : activeEmployees}
                  </strong>
                </div>

                <div className="employee-status leave-status">
                  <span>◷</span>
                  <small>On Leave</small>
                  <strong>
                    {loadingEmployees ? "..." : onLeaveEmployees}
                  </strong>
                </div>

                <div className="employee-status inactive-status">
                  <span>×</span>
                  <small>Inactive</small>
                  <strong>
                    {loadingEmployees ? "..." : inactiveEmployees}
                  </strong>
                </div>
              </div>
            </article>
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 TechFlow ERP</span>
            <span>Built for better teamwork.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
