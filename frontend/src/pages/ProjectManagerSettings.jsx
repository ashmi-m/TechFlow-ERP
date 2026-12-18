
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ProjectManagerSettings.css";

const API_URL = "http://localhost:5000/api/project-manager/settings";

function ProjectManagerSettings() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    designation: "Project Manager",
    department: "",
    location: "",
    bio: "",
  });

  const [originalProfile, setOriginalProfile] = useState(null);

  const [notifications, setNotifications] = useState({
    projectUpdates: true,
    taskAssignments: true,
    taskDeadlines: true,
    teamActivity: false,
    emailNotifications: true,
  });

  const [appearance, setAppearance] = useState("light");

  const [password, setPassword] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  // Get login token
  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Common API headers
  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  });

  // Fetch profile and preferences
  useEffect(() => {
    const fetchSettings = async () => {
      const token = getToken();

      if (!token) {
        setError("Login session not found. Please log in again.");
        setLoading(false);
        return;
      }

      try {
        const [profileResponse, preferencesResponse] =
          await Promise.all([
           fetch(`${API_URL}/profile`, {
  method: "GET",
  headers: getHeaders(),
  cache: "no-store",
}),
fetch(`${API_URL}/preferences`, {
  method: "GET",
  headers: getHeaders(),
  cache: "no-store",
}),
          ]);

        const profileData = await profileResponse.json();
        const preferencesData = await preferencesResponse.json();

        if (!profileResponse.ok) {
          throw new Error(
            profileData.message || "Unable to load profile"
          );
        }

        if (!preferencesResponse.ok) {
          throw new Error(
            preferencesData.message || "Unable to load preferences"
          );
        }

        const user = profileData.user;

        const loadedProfile = {
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          designation: user.designation || "Project Manager",
          department: user.department || "",
          location: user.location || "",
          bio: user.about || "",
        };

        setProfile(loadedProfile);
        setOriginalProfile(loadedProfile);

        const savedNotifications =
          preferencesData.preferences?.notifications || {};

        setNotifications({
          projectUpdates: savedNotifications.projectUpdates ?? true,
          taskAssignments: savedNotifications.taskAssignments ?? true,
          taskDeadlines: savedNotifications.taskDeadlines ?? true,
          teamActivity: savedNotifications.teamActivity ?? false,
          emailNotifications:
            savedNotifications.emailNotifications ?? true,
        });

        setAppearance(
          preferencesData.preferences?.appearance || "light"
        );
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const menuItems = [
    {
      id: "profile",
      icon: "◉",
      title: "My Profile",
      description: "Personal information",
    },
    {
      id: "account",
      icon: "♙",
      title: "Account",
      description: "Account preferences",
    },
    {
      id: "password",
      icon: "▣",
      title: "Password & Security",
      description: "Manage your password",
    },
    {
      id: "notifications",
      icon: "♧",
      title: "Notifications",
      description: "Manage your alerts",
    },
    {
      id: "appearance",
      icon: "◐",
      title: "Appearance",
      description: "Customize your workspace",
    },
  ];

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));

    setSaved(false);
    setMessage("");
    setError("");
  };

  // Save profile to MongoDB
  const handleSaveProfile = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          location: profile.location,
          designation: profile.designation,
          department: profile.department,
          about: profile.bio,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed");
      }

      const updatedUser = data.user;

      const updatedProfile = {
        name: updatedUser.name || "",
        email: updatedUser.email || "",
        phone: updatedUser.phone || "",
        designation: updatedUser.designation || "",
        department: updatedUser.department || "",
        location: updatedUser.location || "",
        bio: updatedUser.about || "",
      };

      setProfile(updatedProfile);
      setOriginalProfile(updatedProfile);
      setEditing(false);
      setSaved(true);
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (originalProfile) {
      setProfile(originalProfile);
    }

    setEditing(false);
    setSaved(false);
    setError("");
    setMessage("");
  };

  // Notification toggle
  const handleNotificationChange = (key) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));

    setMessage("");
    setError("");
  };

  // Save notification preferences
  const handleSaveNotifications = async () => {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/preferences`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          notifications,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save notification settings"
        );
      }

      setMessage("Notification preferences saved successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPassword((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Change password in backend
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (password.newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (password.newPassword !== password.confirm) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/change-password`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          currentPassword: password.current,
          newPassword: password.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password change failed");
      }

      setMessage("Password changed successfully!");

      setPassword({
        current: "",
        newPassword: "",
        confirm: "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Save appearance preference
  const handleSaveAppearance = async () => {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/preferences`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          appearance,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save appearance");
      }

      setMessage("Appearance preference saved successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm(
      "Are you sure you want to log out?"
    );

    if (!confirmLogout) return;

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/project-manager/login", { replace: true });
  };

  const renderProfile = () => (
    <>
      <div className="pms-section-heading">
        <div>
          <span className="pms-eyebrow">PERSONAL SETTINGS</span>
          <h2>My Profile</h2>
          <p>Manage your personal information and professional details.</p>
        </div>

        <button
          className="pms-edit-btn"
          type="button"
          disabled={loading}
          onClick={() => {
            if (editing) {
              handleCancelEdit();
            } else {
              setEditing(true);
              setSaved(false);
            }
          }}
        >
          {editing ? "Cancel" : "✎ Edit Profile"}
        </button>
      </div>

      {loading ? (
        <p>Loading your profile...</p>
      ) : (
        <>
          <div className="pms-profile-banner">
            <div className="pms-profile-avatar">
              {profile.name
                .split(" ")
                .filter(Boolean)
                .map((part) => part[0])
                .join("")
                .toUpperCase()
                .slice(0, 2) || "PM"}
              <span className="pms-online-dot"></span>
            </div>

            <div className="pms-banner-details">
              <h3>{profile.name || "Your Name"}</h3>
              <p>{profile.designation}</p>
              <span>● Active Account</span>
            </div>

            <div className="pms-banner-tag">
              <span>✦</span> PROJECT MANAGER
            </div>
          </div>

          <form onSubmit={handleSaveProfile}>
            <div className="pms-form-section">
              <div className="pms-form-title">
                <div className="pms-title-icon">♙</div>
                <div>
                  <h3>Basic Information</h3>
                  <p>Your personal and contact details</p>
                </div>
              </div>

              <div className="pms-form-grid">
                <div className="pms-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={profile.name}
                    onChange={handleProfileChange}
                    disabled={!editing}
                    required
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="pms-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={profile.email}
                    onChange={handleProfileChange}
                    disabled={!editing}
                    required
                    placeholder="Enter your email"
                  />
                </div>

                <div className="pms-field">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={profile.phone}
                    onChange={handleProfileChange}
                    disabled={!editing}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="pms-field">
                  <label>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={profile.location}
                    onChange={handleProfileChange}
                    disabled={!editing}
                    placeholder="City, Country"
                  />
                </div>
              </div>
            </div>

            <div className="pms-form-section">
              <div className="pms-form-title">
                <div className="pms-title-icon">▤</div>
                <div>
                  <h3>Professional Information</h3>
                  <p>Your role and workplace information</p>
                </div>
              </div>

              <div className="pms-form-grid">
                <div className="pms-field">
                  <label>Designation</label>
                  <input
                    type="text"
                    name="designation"
                    value={profile.designation}
                    onChange={handleProfileChange}
                    disabled={!editing}
                  />
                </div>

                <div className="pms-field">
                  <label>Department</label>
                  <input
                    type="text"
                    name="department"
                    value={profile.department}
                    onChange={handleProfileChange}
                    disabled={!editing}
                    placeholder="Enter department"
                  />
                </div>
              </div>

              <div className="pms-field pms-bio-field">
                <label>About Me</label>
                <textarea
                  name="bio"
                  value={profile.bio}
                  onChange={handleProfileChange}
                  disabled={!editing}
                  placeholder="Write a short professional introduction..."
                  rows="4"
                />
              </div>
            </div>

            {editing && (
              <div className="pms-form-actions">
                <button
                  type="button"
                  className="pms-cancel-btn"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pms-save-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes →"}
                </button>
              </div>
            )}
          </form>
        </>
      )}
    </>
  );

  const renderAccount = () => (
    <>
      <div className="pms-section-heading">
        <div>
          <span className="pms-eyebrow">ACCOUNT PREFERENCES</span>
          <h2>Account Settings</h2>
          <p>Review your workspace and account information.</p>
        </div>
      </div>

      <div className="pms-setting-card">
        <div className="pms-setting-card-icon">♙</div>
        <div className="pms-setting-card-content">
          <h3>Account Role</h3>
          <p>Your assigned access level in TechFlow ERP.</p>
        </div>
        <span className="pms-role-badge">Project Manager</span>
      </div>

      <div className="pms-setting-card">
        <div className="pms-setting-card-icon">✉</div>
        <div className="pms-setting-card-content">
          <h3>Registered Email</h3>
          <p>{profile.email || "Email will be loaded from your account."}</p>
        </div>
      </div>

      <div className="pms-setting-card">
        <div className="pms-setting-card-icon">▤</div>
        <div className="pms-setting-card-content">
          <h3>Workspace</h3>
          <p>TechFlow ERP · Project Management</p>
        </div>
      </div>

      <div className="pms-info-box">
        <strong>Account information</strong>
        <p>
          Your account permissions are managed by the ERP administrator.
          Contact your administrator if you need a role or access change.
        </p>
      </div>
    </>
  );

  const renderPassword = () => (
    <>
      <div className="pms-section-heading">
        <div>
          <span className="pms-eyebrow">ACCOUNT PROTECTION</span>
          <h2>Password & Security</h2>
          <p>Keep your account protected with a strong password.</p>
        </div>
      </div>

      <div className="pms-security-banner">
        <div className="pms-security-icon">♢</div>
        <div>
          <h3>Protect your account</h3>
          <p>Use a unique password that you don't use on other websites.</p>
        </div>
      </div>

      <form className="pms-password-form" onSubmit={handlePasswordSubmit}>
        {[
          {
            name: "current",
            label: "Current Password",
            placeholder: "Enter current password",
          },
          {
            name: "newPassword",
            label: "New Password",
            placeholder: "Enter new password",
          },
          {
            name: "confirm",
            label: "Confirm New Password",
            placeholder: "Confirm new password",
          },
        ].map((field) => (
          <div className="pms-field" key={field.name}>
            <label>{field.label}</label>
            <div className="pms-password-input">
              <input
                type={showPassword ? "text" : "password"}
                name={field.name}
                value={password[field.name]}
                onChange={handlePasswordChange}
                placeholder={field.placeholder}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        ))}

        <div className="pms-password-hint">
          Password must contain at least 8 characters.
        </div>

        <button type="submit" className="pms-save-btn" disabled={saving}>
          {saving ? "Updating..." : "Update Password →"}
        </button>
      </form>

      <div className="pms-setting-card pms-security-note">
        <div className="pms-setting-card-icon">⌑</div>
        <div className="pms-setting-card-content">
          <h3>Login Security</h3>
          <p>
            Your account uses role-based authentication to protect
            project management features.
          </p>
        </div>
      </div>
    </>
  );

  const renderNotifications = () => (
    <>
      <div className="pms-section-heading">
        <div>
          <span className="pms-eyebrow">STAY INFORMED</span>
          <h2>Notifications</h2>
          <p>Choose which activities you want to receive alerts for.</p>
        </div>
      </div>

      <div className="pms-notification-group">
        <h3>Project & Task Alerts</h3>
        <p>Stay updated on your daily project activities.</p>

        {[
          {
            key: "projectUpdates",
            title: "Project Updates",
            description: "Receive updates when project details change.",
          },
          {
            key: "taskAssignments",
            title: "Task Assignments",
            description: "Get notified when tasks are assigned to you.",
          },
          {
            key: "taskDeadlines",
            title: "Task Deadlines",
            description: "Receive reminders about upcoming deadlines.",
          },
          {
            key: "teamActivity",
            title: "Team Activity",
            description: "Stay informed about team progress.",
          },
        ].map((item) => (
          <div className="pms-toggle-row" key={item.key}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={notifications[item.key]}
              className={`pms-switch ${
                notifications[item.key] ? "active" : ""
              }`}
              onClick={() => handleNotificationChange(item.key)}
            >
              <span></span>
            </button>
          </div>
        ))}
      </div>

      <div className="pms-notification-group">
        <h3>Email Preferences</h3>
        <div className="pms-toggle-row">
          <div>
            <strong>Email Notifications</strong>
            <p>Receive notification emails about important activities.</p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={notifications.emailNotifications}
            className={`pms-switch ${
              notifications.emailNotifications ? "active" : ""
            }`}
            onClick={() =>
              handleNotificationChange("emailNotifications")
            }
          >
            <span></span>
          </button>
        </div>
      </div>

      <button
        type="button"
        className="pms-save-btn"
        onClick={handleSaveNotifications}
        disabled={saving}
      >
        {saving ? "Saving..." : "Save Notification Preferences →"}
      </button>
    </>
  );

  const renderAppearance = () => (
    <>
      <div className="pms-section-heading">
        <div>
          <span className="pms-eyebrow">WORKSPACE PERSONALIZATION</span>
          <h2>Appearance</h2>
          <p>Choose the appearance that feels comfortable for your workspace.</p>
        </div>
      </div>

      <div className="pms-appearance-section">
        <h3>Theme Preference</h3>
        <p>Select your preferred workspace theme.</p>

        <div className="pms-theme-options">
          <button
            type="button"
            className={`pms-theme-card ${
              appearance === "light" ? "selected" : ""
            }`}
            onClick={() => setAppearance("light")}
          >
            <div className="pms-theme-preview light-preview">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <strong>Light</strong>
            <small>Clean and minimal</small>
            {appearance === "light" && <span className="pms-theme-check">✓</span>}
          </button>

          <button
            type="button"
            className={`pms-theme-card ${
              appearance === "dark" ? "selected" : ""
            }`}
            onClick={() => setAppearance("dark")}
          >
            <div className="pms-theme-preview dark-preview">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <strong>Dark</strong>
            <small>Comfortable in low light</small>
            {appearance === "dark" && <span className="pms-theme-check">✓</span>}
          </button>
        </div>

        <div className="pms-info-box">
          <strong>Theme preview</strong>
          <p>
            Selected theme: {appearance === "light" ? "Light Mode" : "Dark Mode"}.
            Saving the preference will store it in your account.
          </p>
        </div>

        <button
          type="button"
          className="pms-save-btn"
          onClick={handleSaveAppearance}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Appearance →"}
        </button>
      </div>
    </>
  );

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return renderProfile();
      case "account":
        return renderAccount();
      case "password":
        return renderPassword();
      case "notifications":
        return renderNotifications();
      case "appearance":
        return renderAppearance();
      default:
        return renderProfile();
    }
  };

  return (
    <div className="pms-page">
      <aside className="pms-sidebar">
        <div className="pms-brand">
          <div className="pms-brand-icon">✦</div>
          <div>
            <h3>TechFlow ERP</h3>
            <span>Manage • Build • Grow</span>
          </div>
        </div>

        <div className="pms-back-label">WORKSPACE</div>

        <button
          className="pms-back-dashboard"
          onClick={() => navigate("/project-manager/dashboard")}
        >
          <span>▦</span>
          Back to Dashboard
          <span className="pms-arrow">→</span>
        </button>

        <div className="pms-menu-label">PREFERENCES</div>

        <nav className="pms-menu">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`pms-menu-item ${
                activeTab === item.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveTab(item.id);
                setMessage("");
                setError("");
              }}
            >
              <span className="pms-menu-icon">{item.icon}</span>
              <span className="pms-menu-text">
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
              {activeTab === item.id && (
                <span className="pms-active-indicator"></span>
              )}
            </button>
          ))}
        </nav>

        <div className="pms-sidebar-bottom">
          <div className="pms-help-card">
            <div>✦</div>
            <strong>Need assistance?</strong>
            <p>Contact your administrator for support.</p>
          </div>

          <button className="pms-logout" onClick={handleLogout}>
            ↪ &nbsp; Sign Out
          </button>

          <div className="pms-version">
            Version 1.0.1 <span>● Online</span>
          </div>
        </div>
      </aside>

      <main className="pms-main">
        <header className="pms-topbar">
          <div>
            <div className="pms-top-breadcrumb">
              Workspace <span>/</span> Settings
            </div>
            <h2>Settings</h2>
          </div>

          <div className="pms-top-right">
            <span className="pms-workspace-status">
              <span></span> Workspace Active
            </span>
            <div className="pms-top-avatar">PM</div>
          </div>
        </header>

        <div className="pms-content">
          <section className="pms-welcome">
            <div>
              <span className="pms-eyebrow">WORKSPACE CONTROL CENTER</span>
              <h1>Make it yours.</h1>
              <p>
                Manage your account, personalize your workspace,
                and keep everything running smoothly.
              </p>
            </div>

            <div className="pms-welcome-decoration">
              <div className="pms-decoration-circle">✦</div>
            </div>
          </section>

          {error && (
            <div className="pms-info-box">
              <strong>Something went wrong</strong>
              <p>{error}</p>
            </div>
          )}

          {message && (
            <div className="pms-success-message">
              ✓ {message}
            </div>
          )}

          <div className="pms-breadcrumb-mobile">
            Settings <span>/</span>{" "}
            {menuItems.find((item) => item.id === activeTab)?.title}
          </div>

          <section className="pms-settings-layout">
            <div className="pms-mobile-tabs">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  className={activeTab === item.id ? "active" : ""}
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.title}
                </button>
              ))}
            </div>

            <div className="pms-settings-panel" key={activeTab}>
              {renderContent()}
            </div>
          </section>

          <footer className="pms-footer">
            <span>© 2026 TechFlow ERP</span>
            <span>Designed for smarter teamwork. ✦</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default ProjectManagerSettings;
