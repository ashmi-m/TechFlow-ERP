
import React from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import "./EmployeeProfile.css";

function EmployeeProfile() {
  const navigate = useNavigate();

  let user = {};

  try {
    user = JSON.parse(
      localStorage.getItem("user") ||
      sessionStorage.getItem("user") ||
      "{}"
    );
  } catch {
    user = {};
  }

  const name = user.name || "Employee";
  const email = user.email || "Not available";
  const role = user.role || "Employee";
  const employeeId = user.employeeId || "Not available";
  const department = user.department || "Not assigned";
  const designation = user.designation || "Not assigned";
  const phone = user.phone || "Not available";
  const status = user.status || "Active";

  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/employee/login", { replace: true });
  }

  return (
    <div className="employee-profile-page">
      <Sidebar
        role="employee"
        activeMenu="My Profile"
        onLogout={handleLogout}
      />

      <main className="employee-profile-content">

        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">EMPLOYEE WORKSPACE</span>
            <h1>My Profile</h1>
            <p>Manage your personal information and professional identity.</p>
          </div>

          <div className="profile-heading-badge">
            <span className="online-dot"></span>
            Account Active
          </div>
        </div>

        {/* PROFILE HERO */}
        <section className="profile-hero">

          <div className="profile-avatar">
            {initials || "E"}
          </div>

          <div className="profile-hero-info">
            <span className="profile-welcome">WELCOME BACK</span>
            <h2>{name}</h2>
            <p>{designation}</p>

            <div className="profile-tags">
              <span>{role}</span>
              <span>{employeeId}</span>
            </div>
          </div>

          <div className="profile-hero-status">
            <span className="status-label">EMPLOYMENT STATUS</span>
            <strong>
              <span className="online-dot"></span>
              {status}
            </strong>
          </div>

        </section>

        {/* QUICK INFORMATION */}
        <section className="profile-summary-grid">

          <div className="profile-summary-card">
            <span className="summary-icon">✉</span>
            <div>
              <small>Email Address</small>
              <strong>{email}</strong>
            </div>
          </div>

          <div className="profile-summary-card">
            <span className="summary-icon">▦</span>
            <div>
              <small>Department</small>
              <strong>{department}</strong>
            </div>
          </div>

          <div className="profile-summary-card">
            <span className="summary-icon">♙</span>
            <div>
              <small>Employee ID</small>
              <strong>{employeeId}</strong>
            </div>
          </div>

        </section>

        {/* INFORMATION SECTIONS */}
        <div className="profile-details-grid">

          <section className="profile-detail-card">
            <div className="detail-card-heading">
              <div>
                <span className="detail-eyebrow">YOUR DETAILS</span>
                <h3>Personal Information</h3>
              </div>
              <span className="detail-heading-icon">♙</span>
            </div>

            <div className="detail-row">
              <span>Full Name</span>
              <strong>{name}</strong>
            </div>

            <div className="detail-row">
              <span>Email Address</span>
              <strong>{email}</strong>
            </div>

            <div className="detail-row">
              <span>Phone Number</span>
              <strong>{phone}</strong>
            </div>
          </section>

          <section className="profile-detail-card">
            <div className="detail-card-heading">
              <div>
                <span className="detail-eyebrow">WORKSPACE</span>
                <h3>Professional Information</h3>
              </div>
              <span className="detail-heading-icon">▦</span>
            </div>

            <div className="detail-row">
              <span>Employee ID</span>
              <strong>{employeeId}</strong>
            </div>

            <div className="detail-row">
              <span>Department</span>
              <strong>{department}</strong>
            </div>

            <div className="detail-row">
              <span>Designation</span>
              <strong>{designation}</strong>
            </div>

            <div className="detail-row">
              <span>Role</span>
              <strong>{role}</strong>
            </div>
          </section>

        </div>

        <div className="profile-footer">
          <span>✦</span>
          Your workspace, your progress, your journey.
        </div>

      </main>
    </div>
  );
}

export default EmployeeProfile;
