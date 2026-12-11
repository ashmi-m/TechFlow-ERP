
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./ProjectManagerManagement.css";

const API_URL = "http://localhost:5000/api/project-managers";

const navigationItems = [
  { label: "Dashboard", icon: "⌂", path: "/dashboard" },
  { label: "Employees", icon: "♙", path: "/employees" },
  { label: "Departments", icon: "▦", path: "/departments" },
  { label: "Attendance", icon: "◷", path: "/attendance" },
  { label: "Projects", icon: "▧", path: "/projects" },
  { label: "Project Managers", icon: "♧", path: "/project-managers" },
  { label: "Reports", icon: "▤", path: "/reports" },
];

function ProjectManagerManagement() {
  const navigate = useNavigate();

  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingManager, setEditingManager] = useState(null);
  const [saving, setSaving] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const storedUser =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

  let currentUser = {};

  try {
    currentUser = storedUser ? JSON.parse(storedUser) : {};
  } catch {
    currentUser = {};
  }

  const adminName = currentUser.name || "Administrator";
  const adminInitial = adminName.charAt(0).toUpperCase();
  const adminEmail = currentUser.email || "Admin Workspace";

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  const fetchManagers = async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load managers");
      }

      setManagers(data.managers || []);
    } catch (error) {
      console.error("Fetch managers error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to load managers",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagers();
  }, []);

  const filteredManagers = useMemo(() => {
    const value = search.trim().toLowerCase();

    return managers.filter((manager) =>
      (manager.name || "").toLowerCase().includes(value) ||
      (manager.email || "").toLowerCase().includes(value)
    );
  }, [managers, search]);

  const activeCount = managers.filter(
    (manager) => manager.isActive
  ).length;

  const inactiveCount = managers.length - activeCount;

  const handleNavigate = (path) => {
    navigate(path);
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign out?",
      text: "Are you sure you want to leave your workspace?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sign out",
      cancelButtonText: "Stay here",
      confirmButtonColor: "#08785B",
    });

    if (!result.isConfirmed) return;

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/", { replace: true });
  };

  const handleAdd = () => {
    setEditingManager(null);
    setFormData({ name: "", email: "", password: "" });
    setShowForm(true);
  };

  const handleEdit = (manager) => {
    setEditingManager(manager);

    setFormData({
      name: manager.name || "",
      email: manager.email || "",
      password: "",
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingManager(null);
    setFormData({ name: "", email: "", password: "" });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);

      const isEditing = Boolean(editingManager);

      const url = isEditing
        ? `${API_URL}/${editingManager._id}`
        : API_URL;

      const method = isEditing ? "PUT" : "POST";

      const payload = isEditing
        ? {
            name: formData.name.trim(),
            email: formData.email.trim(),
            ...(formData.password
              ? { password: formData.password }
              : {}),
          }
        : {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
          };

      const response = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save manager");
      }

      setShowForm(false);
      setEditingManager(null);
      setFormData({ name: "", email: "", password: "" });

      await fetchManagers();

      Swal.fire({
        icon: "success",
        title: "Changes saved",
        text: data.message || "Project Manager saved successfully.",
        confirmButtonColor: "#08785B",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Operation failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (manager) => {
    const nextStatus = !manager.isActive;

    const result = await Swal.fire({
      title: `${nextStatus ? "Activate" : "Deactivate"} account?`,
      text: `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${manager.name}'s account?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: nextStatus ? "Activate" : "Deactivate",
      cancelButtonText: "Cancel",
      confirmButtonColor: nextStatus ? "#08785B" : "#B45353",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/${manager._id}/status`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ isActive: nextStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      await fetchManagers();

      Swal.fire({
        icon: "success",
        title: "Status updated",
        text: data.message || "Account status updated successfully.",
        confirmButtonColor: "#08785B",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    }
  };

  return (
    <div className="pm-admin-layout">

      {/* SIDEBAR */}
      <aside className="pm-admin-sidebar">
        <div>
          <div className="pm-brand">
            <div className="pm-brand-mark">T</div>
            <div>
              <strong>TechFlow ERP</strong>
              <small>ENTERPRISE WORKSPACE</small>
            </div>
          </div>

          <div className="pm-sidebar-label">WORKSPACE</div>



<nav className="pm-sidebar-nav">
  {navigationItems.map((item) => (
    <button
      key={item.path}
      type="button"
      className={`pm-nav-item ${
        item.path === "/project-managers" ? "active" : ""
      }`}
      onClick={() => handleNavigate(item.path)}
    >
      <span className="pm-nav-icon">{item.icon}</span>
      <span className="pm-nav-label">{item.label}</span>

      {item.path === "/project-managers" && (
        <span className="pm-nav-indicator" />
      )}
    </button>
  ))}
</nav>

        </div>

        <div className="pm-sidebar-bottom">
          <div className="pm-sidebar-promo">
            <div className="pm-promo-icon">✦</div>
            <strong>Work smarter, together.</strong>
            <span>Your workspace, beautifully organized.</span>
          </div>

          <button
            type="button"
            className="pm-logout-button"
            onClick={handleLogout}
          >
            <span>↪</span>
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <main className="pm-admin-main">

        {/* TOPBAR */}
        <header className="pm-topbar">
          <div className="pm-topbar-heading">
            <span>ADMINISTRATION</span>
            <strong>Management Workspace</strong>
          </div>

          <div className="pm-topbar-actions">
            <div className="pm-online-status">
              <span />
              Online
            </div>

            <div className="pm-profile-wrap">
              <button
                type="button"
                className="pm-profile-button"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <div className="pm-profile-avatar">{adminInitial}</div>
                <div className="pm-profile-copy">
                  <strong>{adminName}</strong>
                  <small>Administrator</small>
                </div>
                <span className="pm-profile-chevron">⌄</span>
              </button>

              {profileOpen && (
                <div className="pm-profile-menu">
                  <strong>{adminEmail}</strong>
                  <span>Administrator account</span>
                  <button type="button" onClick={handleLogout}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <section className="pm-page-content">

          <div className="pm-breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>Project Managers</strong>
          </div>

          <div className="pm-page-header">
            <div>
              <span className="pm-eyebrow">TEAM & ACCESS CONTROL</span>
              <h1>Project Managers</h1>
              <p>
                Manage your project leaders, account access and team ownership.
              </p>
            </div>

            <button
              type="button"
              className="pm-primary-btn"
              onClick={handleAdd}
            >
              <span>＋</span>
              Add Project Manager
            </button>
          </div>

          {/* STATISTICS */}
          <div className="pm-stats-grid">
            <div className="pm-stat-card">
              <div className="pm-stat-icon">♙</div>
              <div>
                <span>Total Managers</span>
                <h2>{managers.length}</h2>
                <small>Registered accounts</small>
              </div>
            </div>

            <div className="pm-stat-card">
              <div className="pm-stat-icon active-icon">✓</div>
              <div>
                <span>Active Managers</span>
                <h2>{activeCount}</h2>
                <small>Currently enabled</small>
              </div>
            </div>

            <div className="pm-stat-card">
              <div className="pm-stat-icon inactive-icon">◷</div>
              <div>
                <span>Inactive Managers</span>
                <h2>{inactiveCount}</h2>
                <small>Access disabled</small>
              </div>
            </div>
          </div>

          {/* MANAGER TABLE */}
          <div className="pm-content-card">
            <div className="pm-content-heading">
              <div>
                <span className="pm-section-kicker">DIRECTORY</span>
                <h2>All Project Managers</h2>
                <p>View and manage your project management team.</p>
              </div>

              <div className="pm-search-box">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search name or email..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div className="pm-table-wrapper">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>PROJECT MANAGER</th>
                    <th>EMAIL ADDRESS</th>
                    <th>ROLE</th>
                    <th>STATUS</th>
                    <th>JOINED DATE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="pm-empty-state">
                        <span className="pm-loader" />
                        Loading project managers...
                      </td>
                    </tr>
                  ) : filteredManagers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="pm-empty-state">
                        {search
                          ? "No matching Project Managers found."
                          : "No Project Managers available."}
                      </td>
                    </tr>
                  ) : (
                    filteredManagers.map((manager) => (
                      <tr key={manager._id}>
                        <td>
                          <div className="pm-person-cell">
                            <div className="pm-avatar">
                              {(manager.name || "P").charAt(0).toUpperCase()}
                            </div>
                            <strong>{manager.name}</strong>
                          </div>
                        </td>

                        <td className="pm-email-cell">{manager.email}</td>

                        <td>
                          <span className="pm-role-badge">
                            Project Manager
                          </span>
                        </td>

                        <td>
                          <span
                            className={`pm-status-badge ${
                              manager.isActive ? "pm-active" : "pm-inactive"
                            }`}
                          >
                            <span />
                            {manager.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="pm-date-cell">
                          {manager.createdAt
                            ? new Date(manager.createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        <td>
                          <div className="pm-action-buttons">
                            <button
                              type="button"
                              className="pm-edit-btn"
                              onClick={() => handleEdit(manager)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className={
                                manager.isActive
                                  ? "pm-deactivate-btn"
                                  : "pm-activate-btn"
                              }
                              onClick={() => handleStatusChange(manager)}
                            >
                              {manager.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pm-table-footer">
              <span>
                Showing <strong>{filteredManagers.length}</strong> of{" "}
                <strong>{managers.length}</strong> managers
              </span>
              <span>TechFlow ERP · Team Directory</span>
            </div>
          </div>

          <footer className="pm-page-footer">
            <span>© {new Date().getFullYear()} TechFlow ERP</span>
            <span>Built for better teamwork.</span>
          </footer>
        </section>
      </main>

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div className="pm-modal-overlay" onClick={closeForm}>
          <div
            className="pm-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pm-modal-header">
              <div>
                <span className="pm-eyebrow">TEAM MANAGEMENT</span>
                <h2>
                  {editingManager
                    ? "Edit Project Manager"
                    : "Add Project Manager"}
                </h2>
                <p>
                  {editingManager
                    ? "Update the manager's account information."
                    : "Create a new Project Manager login account."}
                </p>
              </div>

              <button
                type="button"
                className="pm-close-btn"
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="pm-form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="pm-form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="pm-form-group">
                <label>
                  Password{" "}
                  {editingManager && (
                    <span>(Leave blank to keep current password)</span>
                  )}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={
                    editingManager
                      ? "Enter new password if changing"
                      : "Minimum 8 characters"
                  }
                  minLength={8}
                  required={!editingManager}
                />
              </div>

              <div className="pm-modal-actions">
                <button
                  type="button"
                  className="pm-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pm-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingManager
                      ? "Save Changes"
                      : "Create Manager"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectManagerManagement;
