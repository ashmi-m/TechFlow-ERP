
import React from "react";
import { useNavigate } from "react-router-dom";
import "./Sidebar.css";

const menus = {
  admin: [
    ["⌂", "Dashboard", "/dashboard"],
    ["♙", "Employees", "/employees"],
    ["◷", "Attendance", "/attendance"],
    ["▦", "Departments", "/departments"],
    ["▱", "Projects", "/projects"],
      ["▦", "Calendar", "/calendar"],
    ["♧", "Project Managers", "/project-managers"],
      ["▣", "Leave Management", "/leave-management"],
      ["▤", "Leave Balance", "/leave-balance"],
    ["▥", "Reports", "/reports"],
    ["⚙", "Settings", null],
  ],

  project_manager: [
    ["⌂", "Dashboard", "/project-manager/dashboard"],
    ["▱", "Projects", "/project-manager/projects"],
    ["♙", "Team", "/project-manager/team"],
    ["▤", "Tasks", "/project-manager/tasks"],
    ["▥", "Reports", "/project-manager/reports"],
  ],

  employee: [
    ["⌂", "Dashboard", "/employee/dashboard"],
    ["▱", "My Projects", "/employee/projects"],
    ["▤", "My Tasks", "/employee/tasks"],
    ["◷", "My Attendance", "/employee/attendance"],
    ["▣", "My Leave", "/employee/leave"],
    ["♙", "My Profile", "/employee/profile"],
  ],
};

function Sidebar({
  role = "admin",
  activeMenu = "Dashboard",
  onLogout,
}) {
  const navigate = useNavigate();

  const menuItems = menus[role] || menus.admin;

  // LOGOUT
  function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    const loginRoutes = {
      admin: "/",
      project_manager: "/project-manager/login",
      employee: "/employee/login",
    };

    navigate(loginRoutes[role] || "/", {
      replace: true,
    });
  }

  return (
    <aside className="admin-sidebar">

      {/* BRAND */}
      <div className="brand">
        <div className="brand-mark">TF</div>

        <div className="brand-info">
          <strong>TechFlow ERP</strong>
          <small>Manage • Build • Grow</small>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-nav" aria-label="Main navigation">
        {menuItems.map(([icon, label, path]) => (
          <button
            key={label}
            type="button"
            className={`nav-item ${
              activeMenu === label ? "active" : ""
            }`}
            onClick={() => {
              if (path) {
                navigate(path);
              }
            }}
            disabled={!path}
            aria-current={activeMenu === label ? "page" : undefined}
          >
            <span className="icon" aria-hidden="true">
              {icon}
            </span>

            <span className="nav-label">{label}</span>
          </button>
        ))}
      </nav>

      {/* SIDEBAR BOTTOM */}
      <div className="sidebar-bottom">

        {/* PRODUCTIVITY CARD */}
        <div className="sidebar-promo">
          <div className="promo-mark">✦</div>

          <strong>Stay Productive</strong>

          <span>
            Small progress every day creates great results.
          </span>
        </div>

        {/* LOGOUT */}
        <button
          className="logout-button"
          type="button"
          onClick={handleLogout}
        >
          <span className="icon" aria-hidden="true">
            ⇥
          </span>

          <span>Sign Out</span>
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;
