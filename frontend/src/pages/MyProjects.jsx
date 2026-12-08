
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyProjects.css";

const API_URL = "http://localhost:5000/api/projects";

function MyProjects() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [priorityFilter, setPriorityFilter] = useState("All Priorities");
  const [sortOrder, setSortOrder] = useState("Recently Updated");
  const [selectedProject, setSelectedProject] = useState(null);

  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    try {
      const storedUser =
        localStorage.getItem("user") ||
        sessionStorage.getItem("user");

      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      }
    } catch {
      setCurrentUser(null);
    }
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch projects.");
      }

      const projectList = Array.isArray(data.projects)
        ? data.projects
        : [];

      setProjects(projectList);

      // Keep the currently opened project details in sync after refresh.
      setSelectedProject((current) => {
        if (!current) return null;

        return (
          projectList.find((project) => project._id === current._id) ||
          null
        );
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedProject(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const totalProjects = projects.length;

  const inProgressProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const planningProjects = projects.filter(
    (project) =>
      project.status === "Planning" ||
      project.status === "On Hold"
  ).length;

  const filteredProjects = useMemo(() => {
    let result = [...projects];

    if (search.trim()) {
      const searchValue = search.trim().toLowerCase();

      result = result.filter((project) => {
        const name = project.projectName?.toLowerCase() || "";
        const code = project.projectCode?.toLowerCase() || "";
        const description = project.description?.toLowerCase() || "";

        const teamNames = (project.teamMembers || [])
          .map((member) =>
            typeof member === "object"
              ? `${member.name || ""} ${member.email || ""}`
              : ""
          )
          .join(" ")
          .toLowerCase();

        return (
          name.includes(searchValue) ||
          code.includes(searchValue) ||
          description.includes(searchValue) ||
          teamNames.includes(searchValue)
        );
      });
    }

    if (statusFilter !== "All Status") {
      result = result.filter(
        (project) => project.status === statusFilter
      );
    }

    if (priorityFilter !== "All Priorities") {
      result = result.filter(
        (project) => project.priority === priorityFilter
      );
    }

    if (sortOrder === "Recently Updated") {
      result.sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0) -
          new Date(a.updatedAt || a.createdAt || 0)
      );
    } else if (sortOrder === "Oldest First") {
      result.sort(
        (a, b) =>
          new Date(a.createdAt || 0) -
          new Date(b.createdAt || 0)
      );
    } else if (sortOrder === "Deadline") {
      result.sort(
        (a, b) =>
          new Date(a.deadline || 0) -
          new Date(b.deadline || 0)
      );
    }

    return result;
  }, [projects, search, statusFilter, priorityFilter, sortOrder]);

  const formatDate = (date) => {
    if (!date) return "Not set";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not set";
    }

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getInitials = (name = "") => {
    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "E";
  };

  const getStatusClass = (status = "") =>
    status.toLowerCase().replace(/\s+/g, "-");

  const getPriorityClass = (priority = "") =>
    priority.toLowerCase();

  const getMemberName = (member) => {
    if (typeof member === "string") return "Employee";
    return member?.name || "Unnamed Employee";
  };

  const getMemberDesignation = (member) => {
    if (typeof member !== "object" || !member) {
      return "Team Member";
    }

    return member.designation || member.department || "Team Member";
  };

  const userName =
    currentUser?.name ||
    currentUser?.fullName ||
    "Project Manager";

  const userInitials = getInitials(userName);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/project-manager/login", { replace: true });
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All Status");
    setPriorityFilter("All Priorities");
    setSortOrder("Recently Updated");
  };

  return (
    <div className="my-projects-page">

      {/* SIDEBAR */}
      <aside className="projects-sidebar">
        <div className="projects-brand">
          <div className="projects-brand-icon">T</div>

          <div>
            <h3>TechFlow ERP</h3>
            <span>Manage • Build • Grow</span>
          </div>
        </div>

        <div className="projects-nav-label">WORKSPACE</div>

        <nav className="projects-navigation">
          <button
            onClick={() =>
              navigate("/project-manager/dashboard")
            }
          >
            <span className="projects-nav-icon">⌂</span>
            Dashboard
          </button>

          <button className="active" aria-current="page">
            <span className="projects-nav-icon">▦</span>
            My Projects
            <small>{totalProjects}</small>
          </button>

          <button
            onClick={() => navigate("/project-manager/team")}
          >
            <span className="projects-nav-icon">♙</span>
            Team Members
          </button>

          <button
            onClick={() => navigate("/project-manager/tasks")}
          >
            <span className="projects-nav-icon">▣</span>
            Task Management
          </button>

          <button type="button" title="Reports page is not connected yet">
            <span className="projects-nav-icon">▤</span>
            Reports
          </button>

          <button type="button" title="Settings page is not connected yet">
            <span className="projects-nav-icon">⚙</span>
            Settings
          </button>
        </nav>

        <div className="projects-sidebar-bottom">
          <div className="projects-help-box">
            <div className="projects-help-icon">✦</div>
            <div>
              <strong>Need assistance?</strong>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button className="projects-logout" onClick={logout}>
            <span>↪</span>
            Sign out
          </button>

          <div className="projects-version">
            <span>Version 1.0.1</span>
            <span className="projects-online">
              <i></i> Online
            </span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="projects-main">

        {/* TOPBAR */}
        <header className="projects-topbar">
          <div className="projects-top-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search projects, codes or team members..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search projects"
            />
          </div>

          <div className="projects-top-user">
            <div className="projects-user-avatar">
              {userInitials}
            </div>

            <div className="projects-user-copy">
              <strong>{userName}</strong>
              <span>Project Manager</span>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="projects-content">

          {/* PAGE HEADER */}
          <section className="projects-page-header">
            <div>
              <div className="projects-breadcrumb">
                Workspace <span>/</span> Projects <span>/</span>
                <strong>My Projects</strong>
              </div>

              <span className="projects-eyebrow">
                PROJECT MANAGEMENT
              </span>

              <h1>My Projects</h1>

              <p>
                Track progress, monitor deadlines and keep your
                projects moving forward.
              </p>
            </div>

            <button
              className="projects-create-btn"
              onClick={() =>
                navigate("/project-manager/create-project")
              }
            >
              <span>＋</span> Create Project
            </button>
          </section>

          {/* ERROR */}
          {error && (
            <div className="projects-error" role="alert">
              <div>
                <strong>Unable to load projects</strong>
                <p>{error}</p>
              </div>

              <button onClick={fetchProjects}>Try Again</button>
            </div>
          )}

          {/* SUMMARY CARDS */}
          <section className="projects-summary-grid">
            <article className="projects-summary-card">
              <div className="summary-card-top">
                <span>TOTAL PROJECTS</span>
                <div className="summary-icon">▦</div>
              </div>
              <h2>{loading ? "—" : totalProjects}</h2>
              <p>All assigned projects</p>
              <span className="summary-card-note">
                Your project portfolio
              </span>
            </article>

            <article className="projects-summary-card">
              <div className="summary-card-top">
                <span>IN PROGRESS</span>
                <div className="summary-icon">↗</div>
              </div>
              <h2>{loading ? "—" : inProgressProjects}</h2>
              <p>Currently active projects</p>
              <span className="summary-card-note">
                Work in motion
              </span>
            </article>

            <article className="projects-summary-card">
              <div className="summary-card-top">
                <span>COMPLETED</span>
                <div className="summary-icon">✓</div>
              </div>
              <h2>{loading ? "—" : completedProjects}</h2>
              <p>Successfully completed</p>
              <span className="summary-card-note">
                Delivered projects
              </span>
            </article>

            <article className="projects-summary-card">
              <div className="summary-card-top">
                <span>PLANNING / ON HOLD</span>
                <div className="summary-icon">◷</div>
              </div>
              <h2>{loading ? "—" : planningProjects}</h2>
              <p>Awaiting or paused projects</p>
              <span className="summary-card-note">
                Needs attention
              </span>
            </article>
          </section>

          {/* FILTER BAR */}
          <section className="projects-filter-bar">
            <div className="projects-table-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search by project, code or team member..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Filter project list"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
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
              aria-label="Filter by priority"
            >
              <option>All Priorities</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>

            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              aria-label="Sort projects"
            >
              <option>Recently Updated</option>
              <option>Oldest First</option>
              <option>Deadline</option>
            </select>

            <button
              className="projects-clear-btn"
              onClick={clearFilters}
              type="button"
            >
              Clear
            </button>
          </section>

          {/* PROJECT TABLE */}
          <section className="projects-table-card">
            <div className="projects-table-heading">
              <div>
                <span className="projects-section-eyebrow">
                  PROJECT DIRECTORY
                </span>
                <h3>Project List</h3>
                <p>Review the projects assigned to your workspace.</p>
              </div>

              <span className="projects-count-pill">
                {filteredProjects.length}{" "}
                {filteredProjects.length === 1 ? "Project" : "Projects"}
              </span>
            </div>

            <div className="projects-table-wrapper">
              <table className="projects-table">
                <thead>
                  <tr>
                    <th>PROJECT</th>
                    <th>TEAM</th>
                    <th>START DATE</th>
                    <th>DEADLINE</th>
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>PROGRESS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="projects-empty">
                        <div className="projects-loading">
                          <span className="projects-spinner"></span>
                          Loading your projects...
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="8" className="projects-empty">
                        Project information could not be loaded.
                      </td>
                    </tr>
                  ) : filteredProjects.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="projects-empty">
                        <div className="projects-empty-state">
                          <span>▦</span>
                          <strong>No projects found</strong>
                          <p>
                            Try changing your search or filter settings.
                          </p>
                          <button onClick={clearFilters}>
                            Clear filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProjects.map((project) => {
                      const teamMembers = Array.isArray(project.teamMembers)
                        ? project.teamMembers
                        : [];

                      const progress = Math.min(
                        100,
                        Math.max(0, Number(project.progress) || 0)
                      );

                      return (
                        <tr key={project._id}>
                          <td>
                            <div className="project-name-cell">
                              <strong>{project.projectName}</strong>
                              <span>{project.projectCode}</span>
                            </div>
                          </td>

                          <td>
                            <div className="project-team-avatars">
                              {teamMembers.slice(0, 4).map((member, index) => {
                                const memberName = getMemberName(member);

                                return (
                                  <span
                                    key={
                                      typeof member === "object"
                                        ? member._id || index
                                        : `${project._id}-${index}`
                                    }
                                    className={`project-team-avatar avatar-${index % 4}`}
                                    title={memberName}
                                  >
                                    {getInitials(memberName)}
                                  </span>
                                );
                              })}

                              {teamMembers.length > 4 && (
                                <span className="project-team-more">
                                  +{teamMembers.length - 4}
                                </span>
                              )}

                              {teamMembers.length === 0 && (
                                <span className="no-team">
                                  Not assigned
                                </span>
                              )}
                            </div>
                          </td>

                          <td>{formatDate(project.startDate)}</td>
                          <td>{formatDate(project.deadline)}</td>

                          <td>
                            <span
                              className={`project-priority ${getPriorityClass(
                                project.priority
                              )}`}
                            >
                              {project.priority || "Medium"}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`project-status ${getStatusClass(
                                project.status
                              )}`}
                            >
                              {project.status || "Planning"}
                            </span>
                          </td>

                          <td>
                            <div className="project-progress-cell">
                              <div
                                className="project-progress-track"
                                role="progressbar"
                                aria-valuenow={progress}
                                aria-valuemin="0"
                                aria-valuemax="100"
                                aria-label={`${project.projectName} progress`}
                              >
                                <div
                                  className="project-progress-fill"
                                  style={{ width: `${progress}%` }}
                                ></div>
                              </div>
                              <span>{progress}%</span>
                            </div>
                          </td>

                          <td>
                            <button
                              className="project-view-btn"
                              onClick={() => setSelectedProject(project)}
                            >
                              View Details <span>→</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="projects-table-footer">
              <span>
                Showing {loading ? 0 : filteredProjects.length} of{" "}
                {totalProjects} projects
              </span>

              <button
                onClick={fetchProjects}
                disabled={loading}
                type="button"
              >
                <span>↻</span> {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* PROJECT DETAILS MODAL */}
      {selectedProject && (
        <div
          className="project-modal-overlay"
          onClick={() => setSelectedProject(null)}
        >
          <section
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="project-modal-header">
              <div>
                <span className="project-modal-eyebrow">
                  PROJECT OVERVIEW
                </span>
                <h2 id="project-modal-title">
                  {selectedProject.projectName}
                </h2>
                <span className="project-modal-code">
                  {selectedProject.projectCode}
                </span>
              </div>

              <button
                className="project-modal-x"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
              >
                ×
              </button>
            </div>

            <div className="project-modal-body">
              <div className="project-modal-description">
                <span>DESCRIPTION</span>
                <p>
                  {selectedProject.description ||
                    "No description provided."}
                </p>
              </div>

              <div className="project-modal-stats">
                <div>
                  <span>START DATE</span>
                  <strong>{formatDate(selectedProject.startDate)}</strong>
                </div>

                <div>
                  <span>DEADLINE</span>
                  <strong>{formatDate(selectedProject.deadline)}</strong>
                </div>

                <div>
                  <span>PRIORITY</span>
                  <strong>
                    <span
                      className={`project-priority ${getPriorityClass(
                        selectedProject.priority
                      )}`}
                    >
                      {selectedProject.priority || "Medium"}
                    </span>
                  </strong>
                </div>

                <div>
                  <span>STATUS</span>
                  <strong>
                    <span
                      className={`project-status ${getStatusClass(
                        selectedProject.status
                      )}`}
                    >
                      {selectedProject.status || "Planning"}
                    </span>
                  </strong>
                </div>
              </div>

              <div className="project-modal-progress">
                <div>
                  <span>PROJECT PROGRESS</span>
                  <strong>
                    {Math.min(
                      100,
                      Math.max(0, Number(selectedProject.progress) || 0)
                    )}
                    %
                  </strong>
                </div>

                <div className="project-modal-progress-track">
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, Number(selectedProject.progress) || 0)
                      )}%`,
                    }}
                  ></div>
                </div>
              </div>

              <div className="project-modal-team">
                <div className="project-modal-team-heading">
                  <div>
                    <span>TEAM DIRECTORY</span>
                    <h3>Assigned Team Members</h3>
                  </div>

                  <span className="project-modal-team-count">
                    {selectedProject.teamMembers?.length || 0} Members
                  </span>
                </div>

                {selectedProject.teamMembers?.length > 0 ? (
                  <div className="project-modal-team-list">
                    {selectedProject.teamMembers.map((member, index) => {
                      const name = getMemberName(member);
                      const designation = getMemberDesignation(member);
                      const email =
                        typeof member === "object"
                          ? member.email || ""
                          : "";

                      return (
                        <div
                          className="project-modal-member"
                          key={
                            typeof member === "object"
                              ? member._id || index
                              : `${selectedProject._id}-member-${index}`
                          }
                        >
                          <div className="project-modal-member-avatar">
                            {getInitials(name)}
                          </div>

                          <div className="project-modal-member-copy">
                            <strong>{name}</strong>
                            <span>{designation}</span>
                            {email && <small>{email}</small>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="project-modal-no-team">
                    No team members have been assigned to this project.
                  </div>
                )}
              </div>
            </div>

            <div className="project-modal-footer">
              <button
                className="project-modal-close"
                onClick={() => setSelectedProject(null)}
              >
                Close Details
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default MyProjects;
