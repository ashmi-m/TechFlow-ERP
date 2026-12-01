import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./AdminProjectDetails.css";

const API_URL = "http://localhost:5000/api/projects";

function AdminProjectDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch selected project details
  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication required. Please log in again.");
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch project details."
        );
      }

      if (!data.project) {
        throw new Error("Project details not found.");
      }

      setProject(data.project);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setProject(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not set";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not set";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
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

  // Format progress
  const getProgress = (value) => {
    const progress = Number(value) || 0;
    return Math.min(100, Math.max(0, progress));
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  // Loading screen
  if (loading) {
    return (
      <div className="admin-project-details-state">
        <div className="admin-project-details-loader"></div>
        <h3>Loading project details...</h3>
        <p>Please wait while we retrieve the project information.</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="admin-project-details-state">
        <div className="admin-project-details-error-icon">!</div>

        <h3>Unable to load project</h3>

        <p>{error}</p>

        <div className="admin-project-details-state-actions">
          <button
            type="button"
            onClick={fetchProjectDetails}
          >
            Try Again
          </button>

          <button
            type="button"
            className="secondary"
            onClick={() => navigate("/projects")}
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const progress = getProgress(project.progress);

  const manager =
    project.projectManager &&
    typeof project.projectManager === "object"
      ? project.projectManager
      : null;

  const teamMembers = Array.isArray(project.teamMembers)
    ? project.teamMembers
    : [];

  const statusClass = (project.status || "not-set")
    .toLowerCase()
    .replace(/\s+/g, "-");

  const priorityClass = (project.priority || "not-set").toLowerCase();

  return (
    <div className="admin-project-details-page">

      {/* SIDEBAR */}
      <aside className="admin-project-details-sidebar">

        <div className="admin-project-details-brand">
          <div className="admin-project-details-brand-icon">
            TF
          </div>

          <div>
            <strong>TechFlow ERP</strong>
            <span>MANAGE • BUILD • GROW</span>
          </div>
        </div>

        <nav className="admin-project-details-nav">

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
            onClick={() => navigate("/projects")}
          >
            <span>▱</span>
            Projects
          </button>

        </nav>

        <div className="admin-project-details-sidebar-bottom">

          <div className="admin-project-details-sidebar-promo">
            <strong>TechFlow ERP</strong>
            <span>One workspace. Better teamwork.</span>
          </div>

          <button
            type="button"
            className="admin-project-details-logout"
            onClick={logout}
          >
            <span>↪</span>
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN AREA */}
      <main className="admin-project-details-main">

        {/* TOPBAR */}
        <header className="admin-project-details-topbar">

          <div>
            <span className="admin-project-details-breadcrumb">
              TechFlow ERP / Admin / Projects
            </span>

            <h2>Project Details</h2>
          </div>

          <div className="admin-project-details-profile">

            <div className="admin-project-details-avatar">
              A
            </div>

            <div>
              <strong>Administrator</strong>
              <span>Admin Portal</span>
            </div>

          </div>

        </header>

        {/* CONTENT */}
        <section className="admin-project-details-content">

          {/* BACK BUTTON */}
          <button
            type="button"
            className="admin-project-details-back"
            onClick={() => navigate("/projects")}
          >
            ← Back to Projects
          </button>

          {/* PROJECT HEADING */}
          <div className="admin-project-details-heading">

            <div className="admin-project-details-heading-info">

              <span className="admin-project-details-eyebrow">
                PROJECT OVERVIEW
              </span>

              <h1>
                {project.projectName || "Untitled Project"}
              </h1>

              <p>
                {project.projectCode || "No project code"}
              </p>

            </div>

            <div className="admin-project-details-heading-badges">

              <span
                className={`admin-project-status ${statusClass}`}
              >
                {project.status || "Not set"}
              </span>

              <span
                className={`admin-project-priority ${priorityClass}`}
              >
                {project.priority || "Not set"} Priority
              </span>

            </div>

          </div>

          {/* PROJECT STATISTICS */}
          <div className="admin-project-details-stats">

            <article className="admin-project-details-stat-card">
              <div className="admin-project-details-stat-icon">
                ▱
              </div>

              <span>Team Members</span>

              <strong>{teamMembers.length}</strong>

              <small>Assigned to this project</small>
            </article>

            <article className="admin-project-details-stat-card">
              <div className="admin-project-details-stat-icon">
                ◷
              </div>

              <span>Start Date</span>

              <strong className="date-value">
                {formatDate(project.startDate)}
              </strong>

              <small>Project commencement</small>
            </article>

            <article className="admin-project-details-stat-card">
              <div className="admin-project-details-stat-icon">
                ◴
              </div>

              <span>Deadline</span>

              <strong className="date-value">
                {formatDate(project.deadline)}
              </strong>

              <small>Project completion target</small>
            </article>

          </div>

          {/* PROJECT PROGRESS */}
          <section className="admin-project-details-card">

            <div className="admin-project-details-card-heading">
              <div>
                <span>PROJECT PERFORMANCE</span>
                <h3>Project Progress</h3>
              </div>

              <strong>{progress}%</strong>
            </div>

            <div className="admin-project-details-progress-track">
              <span
                style={{ width: `${progress}%` }}
              ></span>
            </div>

            <div className="admin-project-details-progress-footer">
              <span>Overall completion</span>
              <span>{progress}% completed</span>
            </div>

          </section>

          {/* PROJECT INFORMATION */}
          <div className="admin-project-details-grid">

            {/* DESCRIPTION */}
            <section className="admin-project-details-card">

              <div className="admin-project-details-card-heading">
                <div>
                  <span>PROJECT INFORMATION</span>
                  <h3>About This Project</h3>
                </div>
              </div>

              <p className="admin-project-details-description">
                {project.description ||
                  "No project description has been added yet."}
              </p>

              <div className="admin-project-details-information">

                <div>
                  <span>Project Name</span>
                  <strong>
                    {project.projectName || "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Project Code</span>
                  <strong>
                    {project.projectCode || "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Priority</span>
                  <strong>
                    {project.priority || "Not set"}
                  </strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>
                    {project.status || "Not set"}
                  </strong>
                </div>

                <div>
                  <span>Start Date</span>
                  <strong>
                    {formatDate(project.startDate)}
                  </strong>
                </div>

                <div>
                  <span>Deadline</span>
                  <strong>
                    {formatDate(project.deadline)}
                  </strong>
                </div>

              </div>

            </section>

            {/* PROJECT MANAGER */}
            <section className="admin-project-details-card">

              <div className="admin-project-details-card-heading">
                <div>
                  <span>PROJECT LEADERSHIP</span>
                  <h3>Project Manager</h3>
                </div>
              </div>

              {manager ? (
                <div className="admin-project-details-manager">

                  <div className="admin-project-details-manager-avatar">
                    {getInitials(manager.name)}
                  </div>

                  <div>
                    <strong>
                      {manager.name || "Unnamed Manager"}
                    </strong>

                    <span>Project Manager</span>

                    <small>
                      {manager.email || "Email not available"}
                    </small>
                  </div>

                </div>
              ) : (
                <div className="admin-project-details-no-manager">
                  No project manager assigned.
                </div>
              )}

            </section>

          </div>

          {/* TEAM MEMBERS */}
          <section className="admin-project-details-card admin-project-details-team-card">

            <div className="admin-project-details-card-heading">

              <div>
                <span>TEAM DIRECTORY</span>
                <h3>Assigned Team Members</h3>

                <p>
                  Employees currently assigned to this project.
                </p>
              </div>

              <div className="admin-project-details-team-count">
                {teamMembers.length} Members
              </div>

            </div>

            {teamMembers.length > 0 ? (

              <div className="admin-project-details-team-grid">

                {teamMembers.map((member, index) => {

                  const memberName =
                    typeof member === "object"
                      ? member.name || "Unnamed Employee"
                      : "Employee";

                  const memberEmail =
                    typeof member === "object"
                      ? member.email || ""
                      : "";

                  const memberId =
                    typeof member === "object"
                      ? member.employeeId || ""
                      : "";

                  const designation =
                    typeof member === "object"
                      ? member.designation || "Team Member"
                      : "Team Member";

                  return (
                    <article
                      className="admin-project-details-member"
                      key={
                        typeof member === "object"
                          ? member._id || index
                          : member || index
                      }
                    >

                      <div className="admin-project-details-member-avatar">
                        {getInitials(memberName)}
                      </div>

                      <div className="admin-project-details-member-info">

                        <strong>{memberName}</strong>

                        <span>{designation}</span>

                        {memberEmail && (
                          <small>{memberEmail}</small>
                        )}

                        {memberId && (
                          <small>Employee ID: {memberId}</small>
                        )}

                      </div>

                    </article>
                  );
                })}

              </div>

            ) : (

              <div className="admin-project-details-empty-team">
                <span>♙</span>

                <strong>No team members assigned</strong>

                <small>
                  Team members will appear here when assigned to this project.
                </small>
              </div>

            )}

          </section>

          {/* FOOTER */}
          <footer className="admin-project-details-footer">
            <span>© 2026 TechFlow ERP. All rights reserved.</span>
            <span>Admin Portal • Version 1.0.1</span>
          </footer>

        </section>

      </main>

    </div>
  );
}

export default AdminProjectDetails;