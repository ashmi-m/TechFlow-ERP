import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminProjects.css";

const API_URL = "http://localhost:5000/api/projects";

function AdminProjects() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [priorityFilter, setPriorityFilter] = useState("All Priorities");

  // Fetch all company projects
  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication required. Please log in again.");
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch projects.");
      }

      setProjects(Array.isArray(data.projects) ? data.projects : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Get project manager name
  const getManagerName = (project) => {
    if (
      project.projectManager &&
      typeof project.projectManager === "object"
    ) {
      return project.projectManager.name || "Not assigned";
    }

    return project.projectManagerName || "Not assigned";
  };

  // Get project manager email
  const getManagerEmail = (project) => {
    if (
      project.projectManager &&
      typeof project.projectManager === "object"
    ) {
      return project.projectManager.email || "";
    }

    return "";
  };

  // Get initials
  const getInitials = (name = "") => {
    return name
      .split(" ")
      .filter(Boolean)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Search and filters
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const query = search.trim().toLowerCase();
      const managerName = getManagerName(project);

      const matchesSearch =
        !query ||
        project.projectName?.toLowerCase().includes(query) ||
        project.projectCode?.toLowerCase().includes(query) ||
        managerName.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All Status" ||
        project.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All Priorities" ||
        project.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [projects, search, statusFilter, priorityFilter]);

  // Statistics
  const totalProjects = projects.length;

  const activeProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const planningProjects = projects.filter(
    (project) => ["Planning", "On Hold"].includes(project.status)
  ).length;

  // Format deadline
  const formatDate = (date) => {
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
  };

// Check project deadline status
const getDeadlineStatus = (project) => {
  if (project.status?.toLowerCase() === "completed") {
    return "Completed";
  }

  if (!project.deadline) {
    return "Not set";
  }

  const deadline = new Date(project.deadline);

  if (Number.isNaN(deadline.getTime())) {
    return "Not set";
  }

  // Compare calendar dates, ignoring time
  const deadlineDate = new Date(
    deadline.getFullYear(),
    deadline.getMonth(),
    deadline.getDate()
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return deadlineDate < today ? "Overdue" : "On Time";
};


  // Format progress
  const getProgress = (progress) => {
    const value = Number(progress) || 0;
    return Math.min(100, Math.max(0, value));
  };

  // Open project details
  const openProjectDetails = (projectId) => {
    navigate(`/projects/${projectId}`);
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  return (
    <div className="admin-projects-page">

      {/* SIDEBAR */}
      <aside className="admin-projects-sidebar">

        <div className="admin-projects-brand">
          <div className="admin-projects-brand-icon">
            TF
          </div>

          <div>
            <strong>TechFlow ERP</strong>
            <span>MANAGE • BUILD • GROW</span>
          </div>
        </div>

        <nav className="admin-projects-nav">

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
          >
            <span>⌂</span>
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => navigate("/employees")}
          >
            <span>♙</span>
            Employees
          </button>

          <button
            type="button"
            onClick={() => navigate("/attendance")}
          >
            <span>◷</span>
            Attendance
          </button>

          <button
            type="button"
            onClick={() => navigate("/departments")}
          >
            <span>▦</span>
            Departments
          </button>

          <button
            type="button"
            className="active"
          >
            <span>▱</span>
            Projects
          </button>

        </nav>

        <div className="admin-projects-sidebar-bottom">

          <div className="admin-projects-sidebar-promo">
            <strong>TechFlow ERP</strong>
            <span>One workspace. Better teamwork.</span>
          </div>

          <button
            type="button"
            className="admin-projects-logout"
            onClick={logout}
          >
            <span>↪</span>
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN AREA */}
      <main className="admin-projects-main">

        {/* TOPBAR */}
        <header className="admin-projects-topbar">

          <div>
            <span className="admin-projects-breadcrumb">
              TechFlow ERP / Admin
            </span>

            <h2>Project Management</h2>
          </div>

          <div className="admin-projects-profile">

            <div className="admin-projects-avatar">
              A
            </div>

            <div>
              <strong>Administrator</strong>
              <span>Admin Portal</span>
            </div>

          </div>

        </header>

        {/* CONTENT */}
        <section className="admin-projects-content">

{/* PAGE HEADING */}
<div className="admin-projects-heading">

  <div>
    <span className="admin-projects-eyebrow">
      OVERVIEW
    </span>

    <h1>All Projects</h1>

    <p>
      Monitor and manage projects across your company.
    </p>
  </div>

  <div className="admin-projects-heading-actions">

    <button
      type="button"
      className="admin-projects-refresh"
      onClick={fetchProjects}
      disabled={loading}
    >
      ↻ {loading ? "Loading..." : "Refresh"}
    </button>

    <button
      type="button"
      className="admin-projects-create-btn"
      onClick={() => navigate("/projects/create")}
    >
      + Create Project
    </button>

  </div>

</div>




          {/* ERROR MESSAGE */}
          {error && (
            <div className="admin-projects-error">
              <span>{error}</span>

              <button
                type="button"
                onClick={fetchProjects}
              >
                Retry
              </button>
            </div>
          )}

          {/* STATISTICS */}
          <section className="admin-projects-stats">

            <article className="admin-project-stat-card">
              <div className="admin-project-stat-top">
                <span>Total Projects</span>
                <div>▱</div>
              </div>

              <strong>{loading ? "..." : totalProjects}</strong>
              <small>Projects in the system</small>
            </article>

            <article className="admin-project-stat-card">
              <div className="admin-project-stat-top">
                <span>In Progress</span>
                <div>◷</div>
              </div>

              <strong>{loading ? "..." : activeProjects}</strong>
              <small>Currently active projects</small>
            </article>

            <article className="admin-project-stat-card">
              <div className="admin-project-stat-top">
                <span>Completed</span>
                <div>✓</div>
              </div>

              <strong>{loading ? "..." : completedProjects}</strong>
              <small>Successfully completed</small>
            </article>

            <article className="admin-project-stat-card">
              <div className="admin-project-stat-top">
                <span>Planning / On Hold</span>
                <div>◌</div>
              </div>

              <strong>{loading ? "..." : planningProjects}</strong>
              <small>Projects awaiting progress</small>
            </article>

          </section>

          {/* PROJECT TABLE */}
          <section className="admin-projects-table-card">

            <div className="admin-projects-table-heading">

              <div>
                <span>PROJECT DIRECTORY</span>
                <h3>Company Projects</h3>

                <p>
                  Overview of all projects available in the system.
                </p>
              </div>

              <div className="admin-projects-count">
                {filteredProjects.length} Projects
              </div>

            </div>

            {/* FILTERS */}
            <div className="admin-projects-filters">

              <div className="admin-projects-search">
                <span>⌕</span>

                <input
                  type="search"
                  placeholder="Search project, code or manager..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option>All Status</option>
                <option>Planning</option>
                <option>In Progress</option>
                <option>Completed</option>
                <option>On Hold</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
              >
                <option>All Priorities</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>

            </div>

            {/* TABLE */}
            <div className="admin-projects-table-wrapper">

              <table className="admin-projects-table">

                <thead>
                  <tr>
                    <th>PROJECT</th>
                    <th>PROJECT MANAGER</th>
                    <th>TEAM SIZE</th>
                    <th>DEADLINE</th>
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>PROGRESS</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="admin-projects-empty"
                      >
                        Loading projects...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="admin-projects-empty"
                      >
                        Unable to load projects.
                      </td>
                    </tr>
                  ) : filteredProjects.length === 0 ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="admin-projects-empty"
                      >
                        <div className="admin-projects-no-data">
                          <span>▱</span>

                          <strong>No projects found</strong>

                          <small>
                            Projects will appear here when available.
                          </small>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProjects.map((project) => {
                      const progress = getProgress(project.progress);
                      const manager = getManagerName(project);

                      const statusClass = (project.status || "not-set")
                        .toLowerCase()
                        .replace(/\s+/g, "-");

                      const priorityClass = (
                        project.priority || "not-set"
                      ).toLowerCase();

                      return (
                        <tr key={project._id}>

                          {/* PROJECT NAME */}
                          <td>
                            <div className="admin-project-name">

                              <button
                                type="button"
                                className="admin-project-name-link"
                                onClick={() =>
                                  openProjectDetails(project._id)
                                }
                              >
                                {project.projectName || "Untitled Project"}
                              </button>

                              <span>
                                {project.projectCode || "No project code"}
                              </span>

                            </div>
                          </td>

                          {/* PROJECT MANAGER */}
                          <td>
                            <div className="admin-project-manager">

                              <span className="admin-manager-avatar">
                                {getInitials(manager)}
                              </span>

                              <div>
                                <strong>{manager}</strong>

                                <small>
                                  {getManagerEmail(project)}
                                </small>
                              </div>

                            </div>
                          </td>

                          {/* TEAM SIZE */}
                          <td>
                            {project.teamMembers?.length || 0} members
                          </td>

                          
{/* DEADLINE */}
<td>
  <div className="admin-project-deadline">
    <span>{formatDate(project.deadline)}</span>

    <small
      className={`admin-project-deadline-status ${
        getDeadlineStatus(project)
          .toLowerCase()
          .replace(/\s+/g, "-")
      }`}
    >
      {getDeadlineStatus(project)}
    </small>
  </div>
</td>


                          {/* PRIORITY */}
                          <td>
                            <span
                              className={`admin-project-priority ${priorityClass}`}
                            >
                              {project.priority || "Not set"}
                            </span>
                          </td>

                          {/* STATUS */}
                          <td>
                            <span
                              className={`admin-project-status ${statusClass}`}
                            >
                              {project.status || "Not set"}
                            </span>
                          </td>

                          {/* PROGRESS */}
                          <td>
                            <div className="admin-project-progress">

                              <div className="admin-project-progress-track">
                                <span
                                  style={{
                                    width: `${progress}%`,
                                  }}
                                />
                              </div>

                              <small>{progress}%</small>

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
            <div className="admin-projects-table-footer">
              Showing {filteredProjects.length} of {totalProjects} projects
            </div>

          </section>

          {/* FOOTER */}
          <footer className="admin-projects-footer">
            <span>© 2026 TechFlow ERP. All rights reserved.</span>
            <span>Admin Portal • Version 1.0.1</span>
          </footer>

        </section>

      </main>

    </div>
  );
}

export default AdminProjects;