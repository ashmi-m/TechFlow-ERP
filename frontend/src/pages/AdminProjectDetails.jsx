
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminProjectDetails.css";

const API_URL = "http://localhost:5000/api/projects";
const ASSIGNMENT_URL = `${API_URL}/assignment-options`;

function AdminProjectDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [employees, setEmployees] = useState([]);
  const [managers, setManagers] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    projectName: "",
    projectCode: "",
    description: "",
    projectManager: "",
    startDate: "",
    deadline: "",
    priority: "Medium",
    status: "Planning",
    progress: 0,
    teamMembers: [],
  });

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // FETCH PROJECT DETAILS
  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        navigate("/");
        return;
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch project");
      }

      setProject(data.project);
    } catch (err) {
      console.error("Project Details Error:", err);
      setError(err.message || "Unable to load project details.");
    } finally {
      setLoading(false);
    }
  };

  // FETCH ACTIVE EMPLOYEES
  const fetchEmployees = async () => {
    try {
      setEmployeesLoading(true);

      const token = getToken();

      if (!token) return;

      const response = await fetch(ASSIGNMENT_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch employees");
      }

      setEmployees(Array.isArray(data.employees) ? data.employees : []);
      setManagers(Array.isArray(data.managers) ? data.managers : []);
    } catch (err) {
      console.error("Fetch Employees Error:", err);

      Swal.fire({
        icon: "error",
        title: "Employees Could Not Load",
        text: err.message || "Unable to load employee list.",
        confirmButtonColor: "#237a57",
      });
    } finally {
      setEmployeesLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
    fetchEmployees();
  }, [id]);

  // FORMAT DATE FOR INPUT
  const formatDateForInput = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toISOString().split("T")[0];
  };

  // OPEN EDIT MODAL
  const handleEdit = () => {
    if (!project) return;

    const assignedMemberIds = (project.teamMembers || [])
      .map((member) =>
        typeof member === "object" ? member._id : member
      )
      .filter(Boolean)
      .map(String);

    setFormData({
      projectName: project.projectName || "",
      projectCode: project.projectCode || "",
      description: project.description || "",
      projectManager:
  typeof project.projectManager === "object"
    ? String(project.projectManager?._id || "")
    : String(project.projectManager || ""),
      startDate: formatDateForInput(project.startDate),
      deadline: formatDateForInput(project.deadline),
      priority: project.priority || "Medium",
      status: project.status || "Planning",
      progress: project.progress ?? 0,
      teamMembers: assignedMemberIds,
    });

    setShowEditModal(true);
  };

  // HANDLE INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === "progress" ? Number(value) : value,
    }));
  };

  // ADD OR REMOVE TEAM MEMBERS
  const handleTeamMemberChange = (employeeId) => {
    setFormData((previous) => {
      const alreadySelected = previous.teamMembers.includes(employeeId);

      return {
        ...previous,
        teamMembers: alreadySelected
          ? previous.teamMembers.filter((memberId) => memberId !== employeeId)
          : [...previous.teamMembers, employeeId],
      };
    });
  };

  // UPDATE PROJECT
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!formData.projectName.trim() || !formData.projectCode.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Required Fields",
        text: "Project name and project code are required.",
        confirmButtonColor: "#237a57",
      });
      return;
    }

    if (
      !formData.startDate ||
      !formData.deadline ||
      new Date(formData.deadline) < new Date(formData.startDate)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Dates",
        text: "Please check the project start date and deadline.",
        confirmButtonColor: "#237a57",
      });
      return;
    }

    try {
      setSaving(true);

      const token = getToken();

      if (!token) {
        navigate("/");
        return;
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update project");
      }

      setShowEditModal(false);

      await fetchProjectDetails();

      Swal.fire({
        icon: "success",
        title: "Project Updated!",
        text: "Project details and team members have been updated successfully.",
        confirmButtonColor: "#237a57",
      });
    } catch (err) {
      console.error("Update Project Error:", err);

      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.message || "Something went wrong.",
        confirmButtonColor: "#237a57",
      });
    } finally {
      setSaving(false);
    }
  };

  // DELETE PROJECT
  const handleDelete = async () => {
    const result = await Swal.fire({
      title: "Delete Project?",
      text: "This action cannot be undone. Are you sure you want to delete this project?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#c0392b",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      const token = getToken();

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete project");
      }

      await Swal.fire({
        icon: "success",
        title: "Project Deleted",
        text: "The project has been deleted successfully.",
        confirmButtonColor: "#237a57",
      });

      navigate("/projects");
    } catch (err) {
      console.error("Delete Project Error:", err);

      Swal.fire({
        icon: "error",
        title: "Delete Failed",
        text: err.message || "Something went wrong.",
        confirmButtonColor: "#237a57",
      });
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to sign out?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sign out",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#237a57",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/");
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Completed":
        return "completed";
      case "In Progress":
        return "in-progress";
      case "On Hold":
        return "on-hold";
      default:
        return "planning";
    }
  };

  const getPriorityClass = (priority) => {
    return priority?.toLowerCase() || "medium";
  };

  if (loading) {
    return (
      <div className="project-details-loading">
        <div className="project-spinner"></div>
        <p>Loading project details...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-details-error">
        <div className="error-icon">!</div>
        <h2>Unable to Load Project</h2>
        <p>{error || "Project not found."}</p>

        <div className="error-actions">
          <button onClick={fetchProjectDetails} className="retry-btn">
            Try Again
          </button>

          <button onClick={() => navigate("/projects")} className="back-btn">
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const manager = project.projectManager;

  const teamMembers = Array.isArray(project.teamMembers)
    ? project.teamMembers
    : [];

  return (
    <div className="admin-project-details">
      {/* SIDEBAR */}
      <aside className="project-details-sidebar">
        <div className="project-details-brand">
          <div className="project-brand-symbol">T</div>
          <div>
            <h2>TechFlow</h2>
            <span>ENTERPRISE</span>
          </div>
        </div>

        <div className="project-sidebar-label">WORKSPACE</div>

        <nav className="project-details-nav">
          <button onClick={() => navigate("/dashboard")}>
            <span>⌂</span>
            Dashboard
          </button>

          <button onClick={() => navigate("/employees")}>
            <span>♙</span>
            Employees
          </button>

          <button onClick={() => navigate("/departments")}>
            <span>▦</span>
            Departments
          </button>

          <button onClick={() => navigate("/attendance")}>
            <span>◷</span>
            Attendance
          </button>

          <button className="active" onClick={() => navigate("/projects")}>
            <span>▤</span>
            Projects
            <i className="project-active-indicator"></i>
          </button>
        </nav>

        <div className="project-sidebar-bottom">
          <div className="project-sidebar-help">
            <div className="project-help-icon">✦</div>
            <div>
              <h4>Need assistance?</h4>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button className="project-sidebar-logout" onClick={handleLogout}>
            <span>↪</span>
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="project-details-main">
        <header className="project-details-header">
          <div>
            <p className="project-breadcrumb">
              Workspace / Projects / Project Details
            </p>
            <h1>Project Details</h1>
            <p className="project-header-description">
              View and manage your project information.
            </p>
          </div>

          <div className="project-header-actions">
            <button className="project-edit-btn" onClick={handleEdit}>
              <span>✎</span>
              Edit Project
            </button>

            <button className="project-delete-btn" onClick={handleDelete}>
              <span>⌫</span>
              Delete
            </button>
          </div>
        </header>

        {/* PROJECT OVERVIEW */}
        <section className="project-overview-card">
          <div className="project-overview-top">
            <div>
              <span className="project-code-label">PROJECT CODE</span>
              <h2>{project.projectName}</h2>
              <p className="project-code">{project.projectCode}</p>
            </div>

            <span className={`project-status-badge ${getStatusClass(project.status)}`}>
              {project.status}
            </span>
          </div>

          <div className="project-overview-divider"></div>

          <div className="project-overview-stats">
            <div className="project-stat">
              <span>Priority</span>
              <strong className={`project-priority ${getPriorityClass(project.priority)}`}>
                {project.priority}
              </strong>
            </div>

            <div className="project-stat">
              <span>Team Members</span>
              <strong>{teamMembers.length}</strong>
            </div>

            <div className="project-stat">
              <span>Start Date</span>
              <strong>{formatDate(project.startDate)}</strong>
            </div>

            <div className="project-stat">
              <span>Deadline</span>
              <strong>{formatDate(project.deadline)}</strong>
            </div>
          </div>
        </section>

        {/* PROJECT PROGRESS */}
        <section className="project-details-card">
          <div className="project-section-heading">
            <div>
              <span className="project-section-eyebrow">PERFORMANCE</span>
              <h3>Project Progress</h3>
            </div>
            <strong className="project-progress-number">
              {project.progress || 0}%
            </strong>
          </div>

          <div className="project-progress-track">
            <div
              className="project-progress-fill"
              style={{
                width: `${Math.min(100, Math.max(0, Number(project.progress) || 0))}%`,
              }}
            ></div>
          </div>

          <p className="project-progress-caption">
            Overall completion of this project.
          </p>
        </section>

        {/* DESCRIPTION */}
        <section className="project-details-card">
          <div className="project-section-heading">
            <div>
              <span className="project-section-eyebrow">OVERVIEW</span>
              <h3>Project Description</h3>
            </div>
          </div>

          <p className="project-description-text">
            {project.description || "No description available."}
          </p>
        </section>

        {/* PROJECT MANAGER */}
        <section className="project-details-card">
          <div className="project-section-heading">
            <div>
              <span className="project-section-eyebrow">LEADERSHIP</span>
              <h3>Project Manager</h3>
            </div>
          </div>

          {manager && typeof manager === "object" ? (
            <div className="project-manager-card">
              <div className="project-person-avatar">
                {manager.name?.charAt(0)?.toUpperCase() || "M"}
              </div>
              <div>
                <h4>{manager.name || "Unknown Manager"}</h4>
                <p>{manager.email || "No email available"}</p>
              </div>
            </div>
          ) : (
            <p className="project-empty-text">
              Project manager information is unavailable.
            </p>
          )}
        </section>

        {/* TEAM MEMBERS */}
        <section className="project-details-card">
          <div className="project-section-heading">
            <div>
              <span className="project-section-eyebrow">COLLABORATION</span>
              <h3>Team Members</h3>
            </div>
            <span className="team-count-badge">
              {teamMembers.length} Members
            </span>
          </div>

          {teamMembers.length > 0 ? (
            <div className="project-team-list">
              {teamMembers.map((member, index) => {
                const memberName =
                  typeof member === "object" ? member.name : "Team Member";

                const memberEmail =
                  typeof member === "object" ? member.email : "";

                return (
                  <div
                    className="project-team-member"
                    key={member?._id || member || index}
                  >
                    <div className="project-person-avatar">
                      {memberName?.charAt(0)?.toUpperCase() || "T"}
                    </div>

                    <div className="project-team-member-info">
                      <h4>{memberName || "Team Member"}</h4>
                      <p>{memberEmail || "Employee"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="project-empty-text">
              No team members assigned to this project.
            </p>
          )}
        </section>

        <footer className="project-details-footer">
          TechFlow ERP · Project Management
        </footer>
      </main>

      {/* EDIT PROJECT MODAL */}
      {showEditModal && (
        <div
          className="project-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowEditModal(false);
            }
          }}
        >
          <div className="project-edit-modal">
            <div className="project-modal-header">
              <div>
                <span>PROJECT SETTINGS</span>
                <h2>Edit Project</h2>
                <p>Update your project information.</p>
              </div>

              <button
                type="button"
                className="project-modal-close"
                onClick={() => setShowEditModal(false)}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <div className="project-form-grid">
                <div className="project-form-group">
                  <label>Project Name *</label>
                  <input
                    type="text"
                    name="projectName"
                    value={formData.projectName}
                    onChange={handleChange}
                    placeholder="Enter project name"
                    required
                  />
                </div>

                <div className="project-form-group">
                  <label>Project Code *</label>
                  <input
                    type="text"
                    name="projectCode"
                    value={formData.projectCode}
                    onChange={handleChange}
                    placeholder="Enter project code"
                    required
                  />
                </div>

                <div className="project-form-group project-form-full">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Enter project description"
                    rows="4"
                  />
                </div>
                {/* PROJECT MANAGER SELECTION */}
<div className="project-form-group project-form-full">
  <label>Project Manager *</label>

  <select
    name="projectManager"
    value={formData.projectManager}
    onChange={handleChange}
    required
    disabled={saving}
  >
    <option value="">Select Project Manager</option>

    {managers.map((manager) => (
      <option key={manager._id} value={manager._id}>
        {manager.name} ({manager.email})
      </option>
    ))}
  </select>

  <small>
    Assign this project to an active Project Manager.
  </small>
</div>

                <div className="project-form-group">
                  <label>Start Date *</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="project-form-group">
                  <label>Deadline *</label>
                  <input
                    type="date"
                    name="deadline"
                    value={formData.deadline}
                    onChange={handleChange}
                    min={formData.startDate || undefined}
                    required
                  />
                </div>

                <div className="project-form-group">
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="project-form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Planning">Planning</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>

                {/* TEAM MEMBER SELECTION */}
                <div className="project-form-group project-form-full">
                  <div className="project-team-select-heading">
                    <label>Team Members</label>
                    <span>{formData.teamMembers.length} selected</span>
                  </div>

                  <p className="project-team-select-help">
                    Select employees to assign to this project. Uncheck an
                    employee to remove them.
                  </p>

                  <div className="project-team-select-list">
                    {employeesLoading ? (
                      <p className="project-empty-text">
                        Loading employees...
                      </p>
                    ) : employees.length > 0 ? (
                      employees.map((employee) => {
                        const employeeId = String(employee._id);
                        const checked =
                          formData.teamMembers.includes(employeeId);

                        return (
                          <label
                            className={`project-team-select-item ${
                              checked ? "selected" : ""
                            }`}
                            key={employeeId}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                handleTeamMemberChange(employeeId)
                              }
                              disabled={saving}
                            />

                            <span className="project-team-select-avatar">
                              {employee.name?.charAt(0)?.toUpperCase() || "E"}
                            </span>

                            <span className="project-team-select-info">
                              <strong>{employee.name || "Unnamed Employee"}</strong>
                              <small>
                                {employee.designation || employee.department || employee.email || "Employee"}
                              </small>
                            </span>
                          </label>
                        );
                      })
                    ) : (
                      <p className="project-empty-text">
                        No active employees available.
                      </p>
                    )}
                  </div>
                </div>

                {/* PROGRESS */}
                <div className="project-form-group project-form-full">
                  <div className="project-progress-label-row">
                    <label>Progress</label>
                    <strong>{formData.progress}%</strong>
                  </div>

                  <input
                    className="project-progress-input"
                    type="range"
                    name="progress"
                    min="0"
                    max="100"
                    value={formData.progress}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="project-modal-actions">
                <button
                  type="button"
                  className="project-modal-cancel"
                  onClick={() => setShowEditModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="project-modal-save"
                  disabled={saving || employeesLoading}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProjectDetails;
