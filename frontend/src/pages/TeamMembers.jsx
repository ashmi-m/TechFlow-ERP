
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./TeamMembers.css";

const API_URL = "http://localhost:5000/api";
const EMPTY_STATS = {
  total: 0,
  active: 0,
  onLeave: 0,
  inactive: 0,
  assignments: 0,
};

function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "NA"
  );
}

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function formatStatus(status) {
  const value = String(status || "Active").toLowerCase();

  if (value === "on leave") return "On Leave";
  if (value === "inactive") return "Inactive";
  return "Active";
}

function TeamMembers() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [performanceLoading, setPerformanceLoading] = useState(true);
  const [error, setError] = useState("");
  const [performanceError, setPerformanceError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const handleLogout = useCallback(async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to sign out of TechFlow ERP?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, sign out",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#08785b",
      cancelButtonColor: "#78867d",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    ["token", "user"].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    navigate("/project-manager/login", { replace: true });
  }, [navigate]);

  const handleNavigation = (path) => navigate(path);

  const fetchProjects = useCallback(async () => {
    const token = getToken();

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const response = await fetch(`${API_URL}/projects`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      throw new Error("Your session is invalid or expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Unable to load team members.");
    }

    return Array.isArray(data.projects) ? data.projects : [];
  }, []);

  const fetchPerformance = useCallback(async () => {
    const token = getToken();

    if (!token) {
      throw new Error("Please log in again.");
    }

    const response = await fetch(
      `${API_URL}/tasks/dashboard/team-performance`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load team performance.");
    }

    return Array.isArray(data.teamPerformance)
      ? data.teamPerformance
      : [];
  }, []);

  const loadPageData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);

    setLoading(true);
    setPerformanceLoading(true);
    setError("");
    setPerformanceError("");

    const [projectResult, performanceResult] = await Promise.allSettled([
      fetchProjects(),
      fetchPerformance(),
    ]);

    if (projectResult.status === "fulfilled") {
      setProjects(projectResult.value);
    } else {
      setError(projectResult.reason?.message || "Unable to load projects.");
    }

    if (performanceResult.status === "fulfilled") {
      setPerformance(performanceResult.value);
    } else {
      setPerformance([]);
      setPerformanceError(
        performanceResult.reason?.message ||
          "Team performance is currently unavailable."
      );
    }

    setLoading(false);
    setPerformanceLoading(false);
    setRefreshing(false);
  }, [fetchProjects, fetchPerformance]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  // Build a unique employee directory from all projects.
  const members = useMemo(() => {
    const memberMap = new Map();

    projects.forEach((project) => {
      (project.teamMembers || []).forEach((employee) => {
        if (!employee || typeof employee !== "object") return;

        const id = String(employee._id || employee.employeeId || employee.email || "");
        if (!id) return;

        if (!memberMap.has(id)) {
          memberMap.set(id, {
            ...employee,
            _id: id,
            projectNames: new Set(),
            projectCodes: new Set(),
          });
        }

        const existing = memberMap.get(id);

        if (project.projectName) {
          existing.projectNames.add(project.projectName);
        }

        if (project.projectCode) {
          existing.projectCodes.add(project.projectCode);
        }
      });
    });

    return Array.from(memberMap.values()).map((member) => {
      const stats = performance.find((item) => {
        const sameId =
          item.employeeId &&
          String(item.employeeId) === String(member.employeeId);

        const sameEmail =
          item.email &&
          member.email &&
          item.email.toLowerCase() === member.email.toLowerCase();

        const sameName =
          item.name &&
          member.name &&
          item.name.trim().toLowerCase() === member.name.trim().toLowerCase();

        return sameId || sameEmail || sameName;
      });

      const assigned = Number(stats?.assigned ?? 0);
      const completed = Number(stats?.completed ?? 0);
      const pending = Number(
        stats?.pending ?? Math.max(assigned - completed, 0)
      );

      const progress = Number(
        stats?.progress ??
          (assigned > 0 ? Math.round((completed / assigned) * 100) : 0)
      );

      return {
        ...member,
        status: formatStatus(member.status),
        designation: member.designation || "Team Member",
        department: member.department || "Not assigned",
        email: member.email || "Email not available",
        employeeId: member.employeeId || "Not assigned",
        projectNames: Array.from(member.projectNames),
        projectCodes: Array.from(member.projectCodes),
        assigned,
        completed,
        pending,
        progress: Math.min(100, Math.max(0, progress)),
      };
    });
  }, [projects, performance]);

  const stats = useMemo(() => {
    return members.reduce(
      (result, member) => {
        result.total += 1;
        result[member.status === "Active" ? "active" :
          member.status === "On Leave" ? "onLeave" : "inactive"] += 1;
        result.assignments += member.projectNames.length;
        return result;
      },
      { ...EMPTY_STATS }
    );
  }, [members]);

  const departments = useMemo(() => {
    return [
      "All",
      ...new Set(
        members
          .map((member) => member.department)
          .filter((department) => department && department !== "Not assigned")
      ),
    ].sort((a, b) => {
      if (a === "All") return -1;
      if (b === "All") return 1;
      return a.localeCompare(b);
    });
  }, [members]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member) => {
      const searchableText = [
        member.name,
        member.email,
        member.employeeId,
        member.designation,
        member.department,
        ...member.projectNames,
        ...member.projectCodes,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);
      const matchesStatus =
        statusFilter === "All" || member.status === statusFilter;
      const matchesDepartment =
        departmentFilter === "All" ||
        member.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [members, search, statusFilter, departmentFilter]);

  const handleExport = () => {
    if (filteredMembers.length === 0) {
      Swal.fire({
        icon: "info",
        title: "Nothing to export",
        text: "There are no team members in the current selection.",
        confirmButtonColor: "#08785b",
      });
      return;
    }

    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Designation",
      "Department",
      "Status",
      "Assigned Projects",
      "Assigned Tasks",
      "Completed Tasks",
      "Pending Tasks",
      "Progress",
    ];

    const rows = filteredMembers.map((member) => [
      member.employeeId,
      member.name,
      member.email,
      member.designation,
      member.department,
      member.status,
      member.projectNames.join("; "),
      member.assigned,
      member.completed,
      member.pending,
      `${member.progress}%`,
    ]);

    const csv = [
      headers.map(csvCell).join(","),
      ...rows.map((row) => row.map(csvCell).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "techflow-team-members.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDepartmentFilter("All");
  };

  const managerName = (() => {
    try {
      const user = JSON.parse(
        localStorage.getItem("user") ||
          sessionStorage.getItem("user") ||
          "{}"
      );
      return user.name || "Project Manager";
    } catch {
      return "Project Manager";
    }
  })();

  return (
    <div className="pm-dashboard tm-dashboard">
      {/* SIDEBAR — matching Project Manager Dashboard */}
      <aside className="pm-sidebar">
        <div className="pm-brand">
          <div className="pm-brand-icon">✦</div>
          <div>
            <h3>TechFlow ERP</h3>
            <span>Manage • Build • Grow</span>
          </div>
        </div>

        <nav className="pm-navigation">
          <button
            className="pm-nav-item"
            onClick={() => handleNavigation("/project-manager/dashboard")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className="pm-nav-item"
            onClick={() => handleNavigation("/project-manager/projects")}
          >
            <span>▱</span> My Projects
            <small>{projects.length}</small>
          </button>

          <button
            className="pm-nav-item active"
            onClick={() => handleNavigation("/project-manager/team")}
          >
            <span>♙</span> Team Members
            <small>{members.length}</small>
          </button>

          <button
            className="pm-nav-item"
            onClick={() => handleNavigation("/project-manager/tasks")}
          >
            <span>▣</span> Task Management
          </button>

          <button
            className="pm-nav-item"
            onClick={() => handleNavigation("/project-manager/reports")}
          >
            <span>▤</span> Reports
          </button>

          <button
            className="pm-nav-item"
            onClick={() => handleNavigation("/project-manager/settings")}
          >
            <span>⚙</span> Settings
          </button>
        </nav>

        <div className="pm-sidebar-bottom">
          <div className="pm-help-box">
            <div className="pm-help-icon">✦</div>
            <div>
              <strong>Need help?</strong>
              <p>Contact support for assistance.</p>
            </div>
          </div>

          <button className="pm-logout" onClick={handleLogout}>
            ↪ &nbsp; Logout
          </button>

          <div className="pm-version">
            Version 1.0.1 <span>● Online</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="pm-main">
        {/* TOPBAR */}
        <header className="pm-topbar">
          <div className="pm-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search projects, tasks, team members..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search team members"
            />
          </div>

          <div className="pm-top-actions">
            <button
              className="pm-notification"
              onClick={() =>
                Swal.fire({
                  icon: "info",
                  title: "Notifications",
                  text: "You are all caught up!",
                  confirmButtonColor: "#08785b",
                })
              }
              aria-label="Notifications"
            >
              ♧
            </button>

            <div className="pm-user">
              <div className="pm-avatar">{getInitials(managerName)}</div>
              <div>
                <strong>{managerName}</strong>
                <span>Project Manager</span>
              </div>
              <span className="pm-dropdown">⌄</span>
            </div>
          </div>
        </header>

        {/* TEAM MEMBERS PAGE */}
        <div className="pm-content tm-page">
          <section className="tm-header">
            <div className="tm-header-content">
              <div className="tm-breadcrumb">
                Project Manager <span className="tm-breadcrumb-divider">/</span>
                <span className="tm-breadcrumb-current">Team Members</span>
              </div>

              <span className="tm-eyebrow">PEOPLE &amp; COLLABORATION</span>
              <h1>Team Members</h1>
              <p>
                View your team, track employee assignments, and monitor
                individual task progress.
              </p>
            </div>

            <div className="tm-header-actions">
              <button
                className="tm-refresh-button"
                onClick={() => loadPageData(true)}
                disabled={refreshing}
              >
                <span className={refreshing ? "tm-refreshing" : ""}>↻</span>
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>

              <button
                className="tm-export-button"
                onClick={handleExport}
                disabled={filteredMembers.length === 0}
              >
                ↓ Export CSV
              </button>
            </div>
          </section>

          {error && (
            <div className="tm-error" role="alert">
              <span className="tm-error-icon">!</span>
              <div>
                <h3>Unable to load team directory</h3>
                <p>{error}</p>
              </div>
              <button onClick={() => loadPageData(true)}>Try again</button>
            </div>
          )}

          {/* STATISTICS */}
          <section className="tm-stats-grid">
            <article className="tm-stat-card">
              <div className="tm-stat-top">
                <div className="tm-stat-icon">♙</div>
                <span className="tm-stat-label">TEAM SIZE</span>
              </div>
              <h2>{loading ? "—" : stats.total}</h2>
              <p>Total team members</p>
              <small>Unique employees across your projects</small>
            </article>

            <article className="tm-stat-card">
              <div className="tm-stat-top">
                <div className="tm-stat-icon tm-icon-active">✓</div>
                <span className="tm-stat-label">ACTIVE</span>
              </div>
              <h2>{loading ? "—" : stats.active}</h2>
              <p>Active employees</p>
              <small>Currently available team members</small>
            </article>

            <article className="tm-stat-card">
              <div className="tm-stat-top">
                <div className="tm-stat-icon tm-icon-leave">◷</div>
                <span className="tm-stat-label">ON LEAVE</span>
              </div>
              <h2>{loading ? "—" : stats.onLeave}</h2>
              <p>Employees on leave</p>
              <small>Temporarily unavailable</small>
            </article>

            <article className="tm-stat-card">
              <div className="tm-stat-top">
                <div className="tm-stat-icon tm-icon-assignments">▤</div>
                <span className="tm-stat-label">ASSIGNMENTS</span>
              </div>
              <h2>{loading ? "—" : stats.assignments}</h2>
              <p>Project assignments</p>
              <small>Across all projects you manage</small>
            </article>
          </section>

          {/* DIRECTORY */}
          <section className="tm-content-card">
            <div className="tm-content-header">
              <div>
                <span className="tm-section-eyebrow">TEAM DIRECTORY</span>
                <h2>Employee Directory</h2>
                <p>
                  Search and filter employees assigned to your projects.
                </p>
              </div>

              <div className="tm-member-count">
                <span className="tm-count-dot"></span>
                {filteredMembers.length} Members
              </div>
            </div>

            <div className="tm-toolbar">
              <div className="tm-search-wrapper">
                <span className="tm-search-icon">⌕</span>
                <input
                  type="search"
                  placeholder="Search name, email, ID, project..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search employee directory"
                />
                {search && (
                  <button
                    className="tm-clear-search"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              <select
                className="tm-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by employee status"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>

              <select
                className="tm-status-filter"
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                aria-label="Filter by department"
              >
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department === "All" ? "All Departments" : department}
                  </option>
                ))}
              </select>

              <button
                className="tm-reset-button"
                onClick={clearFilters}
                disabled={
                  !search &&
                  statusFilter === "All" &&
                  departmentFilter === "All"
                }
              >
                Reset
              </button>
            </div>

            {performanceError && (
              <div className="tm-performance-note">
                <span>ⓘ</span>
                Task performance is unavailable. Employee and project
                assignment details are still shown.
              </div>
            )}

            {loading ? (
              <div className="tm-message">
                <div className="tm-spinner"></div>
                <h3>Loading your team</h3>
                <p>Fetching employee and project information...</p>
              </div>
            ) : !error && members.length === 0 ? (
              <div className="tm-empty">
                <div className="tm-empty-icon">♙</div>
                <h3>No team members yet</h3>
                <p>
                  Employees assigned to your projects will appear here once
                  project assignments are available.
                </p>
                <button
                  onClick={() => handleNavigation("/project-manager/projects")}
                >
                  View My Projects
                </button>
              </div>
            ) : !error && filteredMembers.length === 0 ? (
              <div className="tm-empty tm-filter-empty">
                <div className="tm-empty-icon">⌕</div>
                <h3>No matching employees</h3>
                <p>
                  Try changing your search term or selecting a different filter.
                </p>
                <button onClick={clearFilters}>Clear Filters</button>
              </div>
            ) : !error ? (
              <div className="tm-table-wrapper">
                <table className="tm-table">
                  <thead>
                    <tr>
                      <th>EMPLOYEE</th>
                      <th>EMPLOYEE ID</th>
                      <th>DESIGNATION</th>
                      <th>DEPARTMENT</th>
                      <th>PROJECTS</th>
                      <th>TASK PROGRESS</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member._id}>
                        <td>
                          <div className="tm-employee">
                            <div className="tm-avatar">
                              {getInitials(member.name)}
                            </div>
                            <div className="tm-employee-details">
                              <h4>{member.name || "Unnamed Employee"}</h4>
                              <span>{member.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="tm-employee-id">{member.employeeId}</td>

                        <td>
                          <span className="tm-designation">
                            {member.designation}
                          </span>
                        </td>

                        <td>
                          <span className="tm-department">
                            {member.department}
                          </span>
                        </td>

                        <td>
                          <div className="tm-project-count">
                            <strong>{member.projectNames.length}</strong>
                            <span>
                              {member.projectNames.length === 1
                                ? "Project"
                                : "Projects"}
                            </span>
                          </div>
                          {member.projectNames.length > 0 && (
                            <div className="tm-project-names">
                              {member.projectNames.join(", ")}
                            </div>
                          )}
                        </td>

                        <td>
                          <div className="tm-progress-cell">
                            <div className="tm-progress-numbers">
                              <strong>{member.progress}%</strong>
                              <span>
                                {performanceLoading
                                  ? "Loading..."
                                  : `${member.completed}/${member.assigned} tasks`}
                              </span>
                            </div>
                            <div className="tm-progress-track">
                              <div
                                className="tm-progress-fill"
                                style={{ width: `${member.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`tm-status ${
                              member.status === "Active"
                                ? "active"
                                : member.status === "On Leave"
                                ? "on-leave"
                                : "inactive"
                            }`}
                          >
                            <span className="tm-status-dot"></span>
                            {member.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {!loading && !error && filteredMembers.length > 0 && (
              <div className="tm-table-footer">
                <span>
                  Showing <strong>{filteredMembers.length}</strong> of{" "}
                  <strong>{members.length}</strong> team members
                </span>
                <span>
                  Updated from your project assignments
                </span>
              </div>
            )}
          </section>

          <footer className="tm-page-footer">
            © {new Date().getFullYear()} TechFlow ERP. All rights reserved.
          </footer>
        </div>
      </main>
    </div>
  );
}

export default TeamMembers;
