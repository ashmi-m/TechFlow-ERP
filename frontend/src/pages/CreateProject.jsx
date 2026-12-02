
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./CreateProject.css";

const API_URL = "http://localhost:5000/api/projects";

function CreateProject() {
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = location.pathname === "/projects/create";

  const projectsPath = isAdmin
    ? "/projects"
    : "/project-manager/projects";

  const dashboardPath = isAdmin
    ? "/projects"
    : "/project-manager/dashboard";

  const [formData, setFormData] = useState({
    projectName: "",
    projectCode: "",
    description: "",
    projectManager: "",
    teamMembers: [],
    startDate: "",
    deadline: "",
    priority: "Medium",
    status: "Planning",
    progress: 0,
  });

  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeDropdownOpen, setEmployeeDropdownOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  // Get authentication token
  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Fetch Project Managers and Employees
  useEffect(() => {
    const fetchAssignmentOptions = async () => {
      try {
        const token = getToken();

        if (!token) {
          throw new Error("Please log in again.");
        }

        const response = await fetch(
          `${API_URL}/assignment-options`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load assignment options."
          );
        }

        setManagers(data.managers || []);
        setEmployees(data.employees || []);
      } catch (error) {
        setOptionsError(error.message);
      } finally {
        setOptionsLoading(false);
      }
    };

    fetchAssignmentOptions();
  }, []);

  // Filter employees using search
  const filteredEmployees = useMemo(() => {
    const search = employeeSearch.trim().toLowerCase();

    if (!search) return employees;

    return employees.filter((employee) => {
      return (
        employee.name?.toLowerCase().includes(search) ||
        employee.email?.toLowerCase().includes(search) ||
        employee.employeeId?.toLowerCase().includes(search) ||
        employee.designation?.toLowerCase().includes(search) ||
        employee.department?.toLowerCase().includes(search)
      );
    });
  }, [employees, employeeSearch]);

  // Selected employee details
  const selectedEmployees = useMemo(() => {
    return employees.filter((employee) =>
      formData.teamMembers.includes(employee._id)
    );
  }, [employees, formData.teamMembers]);

  // Handle normal input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "startDate" &&
      prev.deadline &&
      value > prev.deadline
        ? { deadline: "" }
        : {}),
    }));
  };

  // Select or remove employees
  const toggleEmployee = (employeeId) => {
    setFormData((prev) => {
      const alreadySelected = prev.teamMembers.includes(employeeId);

      return {
        ...prev,
        teamMembers: alreadySelected
          ? prev.teamMembers.filter((id) => id !== employeeId)
          : [...prev.teamMembers, employeeId],
      };
    });
  };

  // Remove selected employee chip
  const removeEmployee = (employeeId) => {
    setFormData((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.filter(
        (id) => id !== employeeId
      ),
    }));
  };

  // Validate project form
  const validateForm = () => {
    if (!formData.projectName.trim()) {
      return "Please enter a project name.";
    }

    if (!formData.projectCode.trim()) {
      return "Please enter a project code.";
    }

    if (isAdmin && !formData.projectManager) {
      return "Please select a Project Manager.";
    }

    if (isAdmin && managers.length === 0) {
      return "No active Project Managers are available.";
    }

    if (!formData.startDate || !formData.deadline) {
      return "Please select both start date and deadline.";
    }

    if (formData.deadline < formData.startDate) {
      return "Deadline cannot be earlier than the start date.";
    }

    if (formData.teamMembers.length === 0) {
      return "Please assign at least one team member.";
    }

    return "";
  };

  // Submit project
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      Swal.fire({
        icon: "warning",
        title: "Check Project Details",
        text: validationError,
        confirmButtonColor: "#08785B",
      });

      return;
    }

    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const projectData = {
        projectName: formData.projectName.trim(),
        projectCode: formData.projectCode.trim().toUpperCase(),
        description: formData.description.trim(),

        ...(isAdmin && {
          projectManager: formData.projectManager,
        }),

        teamMembers: formData.teamMembers,
        startDate: formData.startDate,
        deadline: formData.deadline,
        priority: formData.priority,
        status: formData.status,
        progress: Number(formData.progress),
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(projectData),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create project."
        );
      }

      await Swal.fire({
        icon: "success",
        title: "Project Created!",
        text: `${formData.projectName} has been successfully created.`,
        confirmButtonText: "Continue",
        confirmButtonColor: "#08785B",
        timer: 2200,
        timerProgressBar: true,
      });

      navigate(projectsPath, { replace: true });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Creation Failed",
        text: error.message || "Something went wrong.",
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  };

  // Cancel
  const handleCancel = () => {
    if (!loading) {
      navigate(dashboardPath);
    }
  };

  return (
    <div className="create-project-page">
      <div className="create-project-container">

        {/* PAGE HEADER */}
        <header className="create-project-header">
          <div className="create-header-content">
            <div className="create-project-breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-divider">/</span>
              <span>Projects</span>
              <span className="breadcrumb-divider">/</span>
              <span className="breadcrumb-current">New Project</span>
            </div>

            <div className="create-title-row">
              <div>
                <div className="create-eyebrow">
                  PROJECT MANAGEMENT
                </div>

                <h1>Create New Project</h1>

                <p>
                  Bring your team together and turn great ideas into
                  meaningful results.
                </p>
              </div>

              <div className="create-header-mark">
                <span>✦</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="create-back-btn"
            onClick={handleCancel}
            disabled={loading}
          >
            <span>←</span>
            {isAdmin ? "All Projects" : "Dashboard"}
          </button>
        </header>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="create-project-form">

          {/* BASIC INFORMATION */}
          <section className="create-form-card">
            <div className="create-section-heading">
              <div className="create-section-icon">
                <span>01</span>
              </div>

              <div>
                <h3>Project Overview</h3>
                <p>
                  Start with the essential details of your project.
                </p>
              </div>
            </div>

            <div className="create-form-grid">

              <div className="create-form-group">
                <label>
                  Project Name <span>*</span>
                </label>

                <input
                  type="text"
                  name="projectName"
                  placeholder="e.g. Website Redesign"
                  value={formData.projectName}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />

                <small>Choose a clear and meaningful project name.</small>
              </div>

              <div className="create-form-group">
                <label>
                  Project Code <span>*</span>
                </label>

                <input
                  type="text"
                  name="projectCode"
                  placeholder="e.g. PRJ001"
                  value={formData.projectCode}
                  onChange={handleChange}
                  maxLength={20}
                  required
                />

                <small>Use a unique code to identify your project.</small>
              </div>

              <div className="create-form-group full-width">
                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Describe the purpose, objectives and expected outcomes..."
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  maxLength={1000}
                />

                <div className="create-character-count">
                  {formData.description.length}/1000
                </div>
              </div>

            </div>
          </section>

          {/* PROJECT MANAGER */}
          {isAdmin && (
            <section className="create-form-card">
              <div className="create-section-heading">
                <div className="create-section-icon">
                  <span>02</span>
                </div>

                <div>
                  <h3>Project Leadership</h3>
                  <p>
                    Choose the person responsible for leading this project.
                  </p>
                </div>
              </div>

              <div className="create-form-group">
                <label>
                  Assign Project Manager <span>*</span>
                </label>

                <select
                  name="projectManager"
                  value={formData.projectManager}
                  onChange={handleChange}
                  required
                  disabled={optionsLoading}
                >
                  <option value="">
                    {optionsLoading
                      ? "Loading managers..."
                      : "Select a Project Manager"}
                  </option>

                  {managers.map((manager) => (
                    <option
                      key={manager._id}
                      value={manager._id}
                    >
                      {manager.name} — {manager.email}
                    </option>
                  ))}
                </select>

                <small>
                  Only active Project Managers are displayed.
                </small>
              </div>
            </section>
          )}

          {/* TEAM MEMBERS */}
          <section className="create-form-card">
            <div className="create-section-heading">
              <div className="create-section-icon">
                <span>{isAdmin ? "03" : "02"}</span>
              </div>

              <div>
                <h3>Build Your Team</h3>
                <p>
                  Select the employees who will work on this project.
                </p>
              </div>

              <div className="create-team-count">
                {formData.teamMembers.length}
                <span>Selected</span>
              </div>
            </div>

            {optionsError && (
              <div className="create-options-error">
                {optionsError}
              </div>
            )}

            <div className="create-employee-search">
              <span className="create-search-icon">⌕</span>

              <input
                type="text"
                placeholder="Search by name, email, ID or department..."
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                onFocus={() => setEmployeeDropdownOpen(true)}
                disabled={optionsLoading}
              />

              {employeeSearch && (
                <button
                  type="button"
                  onClick={() => setEmployeeSearch("")}
                  aria-label="Clear employee search"
                >
                  ×
                </button>
              )}
            </div>

            {optionsLoading ? (
              <div className="create-loading-state">
                <span className="create-spinner"></span>
                Loading employees...
              </div>
            ) : (
              <div className="create-employee-list">
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map((employee) => {
                    const selected = formData.teamMembers.includes(
                      employee._id
                    );

                    return (
                      <button
                        type="button"
                        key={employee._id}
                        className={`create-employee-option ${
                          selected ? "selected" : ""
                        }`}
                        onClick={() => toggleEmployee(employee._id)}
                        aria-pressed={selected}
                      >
                        <span className="create-employee-avatar">
                          {employee.photo ? (
                            <img
                              src={employee.photo}
                              alt=""
                            />
                          ) : (
                            employee.name?.charAt(0).toUpperCase() || "E"
                          )}
                        </span>

                        <span className="create-employee-info">
                          <strong>{employee.name}</strong>
                          <small>
                            {employee.designation || "Employee"}
                            {employee.department
                              ? ` · ${employee.department}`
                              : ""}
                          </small>
                        </span>

                        <span className="create-employee-check">
                          {selected ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="create-empty-employees">
                    <span>⌕</span>
                    <strong>No employees found</strong>
                    <small>Try another search term.</small>
                  </div>
                )}
              </div>
            )}

            {/* SELECTED EMPLOYEES */}
            {selectedEmployees.length > 0 && (
              <div className="create-selected-section">
                <div className="create-selected-heading">
                  <span>Selected team members</span>
                  <span>{selectedEmployees.length} people</span>
                </div>

                <div className="create-selected-chips">
                  {selectedEmployees.map((employee) => (
                    <div
                      className="create-selected-chip"
                      key={employee._id}
                    >
                      <span className="create-chip-avatar">
                        {employee.name?.charAt(0).toUpperCase()}
                      </span>

                      <span>{employee.name}</span>

                      <button
                        type="button"
                        onClick={() => removeEmployee(employee._id)}
                        aria-label={`Remove ${employee.name}`}
                        disabled={loading}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="create-team-note">
              Select an employee to add them to the project team.
            </div>
          </section>

          {/* PROJECT TIMELINE */}
          <section className="create-form-card">
            <div className="create-section-heading">
              <div className="create-section-icon">
                <span>{isAdmin ? "04" : "03"}</span>
              </div>

              <div>
                <h3>Project Timeline</h3>
                <p>
                  Define when the project begins and when it should finish.
                </p>
              </div>
            </div>

            <div className="create-form-grid">
              <div className="create-form-group">
                <label>
                  Start Date <span>*</span>
                </label>

                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="create-form-group">
                <label>
                  Target Deadline <span>*</span>
                </label>

                <input
                  type="date"
                  name="deadline"
                  min={formData.startDate || undefined}
                  value={formData.deadline}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </section>

          {/* PROJECT SETTINGS */}
          <section className="create-form-card">
            <div className="create-section-heading">
              <div className="create-section-icon">
                <span>{isAdmin ? "05" : "04"}</span>
              </div>

              <div>
                <h3>Project Settings</h3>
                <p>
                  Set the priority, current status and progress.
                </p>
              </div>
            </div>

            <div className="create-form-grid">

              <div className="create-form-group">
                <label>Priority</label>

                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>

              <div className="create-form-group">
                <label>Project Status</label>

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

              <div className="create-form-group full-width">
                <div className="create-progress-heading">
                  <label>Initial Project Progress</label>
                  <strong>{formData.progress}%</strong>
                </div>

                <input
                  type="range"
                  name="progress"
                  min="0"
                  max="100"
                  value={formData.progress}
                  onChange={handleChange}
                  className="create-progress-slider"
                />

                <div className="create-progress-track">
                  <div
                    className="create-progress-fill"
                    style={{
                      width: `${formData.progress}%`,
                    }}
                  ></div>
                </div>

                <div className="create-range-labels">
                  <span>Not Started</span>
                  <span>Halfway</span>
                  <span>Completed</span>
                </div>
              </div>

            </div>
          </section>

          {/* FORM FOOTER */}
          <div className="create-form-footer">
            <div className="create-footer-note">
              <span>✦</span>
              Your project details will be saved securely.
            </div>

            <div className="create-form-actions">
              <button
                type="button"
                className="create-cancel-btn"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="create-submit-btn"
                disabled={loading || optionsLoading}
              >
                {loading ? (
                  <>
                    <span className="create-button-spinner"></span>
                    Creating...
                  </>
                ) : (
                  <>
                    Create Project
                    <span>→</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

        <div className="create-bottom-caption">
          TECHFLOW ERP <span>·</span> PROJECT WORKSPACE
        </div>

      </div>
    </div>
  );
}

export default CreateProject;
