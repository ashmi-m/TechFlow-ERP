


import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Projectmanagerlogin.css";

const API_URL = "http://localhost:5000/api/auth/login";

function Projectmanagerlogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("pm-login-theme") === "dark"
        ? "dark"
        : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("pm-login-theme", theme);
    } catch {
      // Theme preference is optional.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((previous) =>
      previous === "dark" ? "light" : "dark"
    );
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Invalid email or password."
        );
      }

      if (data.user?.role !== "project_manager") {
        throw new Error(
          "Access denied. Please use a Project Manager account."
        );
      }

      const storage = rememberMe ? localStorage : sessionStorage;
      const otherStorage = rememberMe ? sessionStorage : localStorage;

      otherStorage.removeItem("token");
      otherStorage.removeItem("user");

      storage.setItem("token", data.token);
      storage.setItem("user", JSON.stringify(data.user));

      navigate("/project-manager/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Cannot connect to the server. Please make sure the backend is running."
          : err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={`pm-login-page pm-theme-${theme}`}>
      <div className="pm-login-container">

        {/* LEFT HERO SECTION */}
        <section className="pm-hero-section">

          <div className="pm-brand">
            <div className="pm-logo" aria-hidden="true">T</div>
            <h2>
              TechFlow <span>ERP</span>
            </h2>
          </div>

          <div className="pm-portal-badge">
            <span aria-hidden="true">✦</span>
            PROJECT MANAGER PORTAL
          </div>

          <div className="pm-hero-content">

            <div className="pm-hero-text">
              <span className="pm-hero-eyebrow">
                YOUR PROJECT WORKSPACE
              </span>

              <h1>
                Plan.
                <br />
                Track.
                <br />
                Deliver.
                <br />
                <span>Together.</span>
              </h1>

              <p>
                Manage your projects, coordinate your team,
                and achieve more with TechFlow ERP.
              </p>

              <div className="pm-features">
                <div className="pm-feature">
                  <span className="pm-feature-icon">✓</span>
                  <span>Manage Projects</span>
                </div>

                <div className="pm-feature">
                  <span className="pm-feature-icon">◷</span>
                  <span>Track Milestones</span>
                </div>

                <div className="pm-feature">
                  <span className="pm-feature-icon">♧</span>
                  <span>Lead Your Team</span>
                </div>
              </div>
            </div>

            {/* PROJECT PREVIEW CARDS */}
            <div
              className="pm-workspace"
              aria-label="Project management preview"
            >
              <div className="pm-orbit pm-orbit-one"></div>
              <div className="pm-orbit pm-orbit-two"></div>
              <div className="pm-decoration-dot"></div>

              <article className="pm-preview-card pm-project-card">
                <div className="pm-preview-card-top">
                  <div>
                    <span className="pm-preview-label">
                      PROJECT OVERVIEW
                    </span>
                    <h3>Website Redesign</h3>
                  </div>
                  <span className="pm-preview-menu">•••</span>
                </div>

                <div className="pm-preview-project-meta">
                  <span className="pm-preview-status">
                    <i></i>
                    In Progress
                  </span>
                  <span className="pm-preview-date">
                    Due 24 Dec
                  </span>
                </div>

                <div className="pm-preview-progress-heading">
                  <span>Project progress</span>
                  <strong>75%</strong>
                </div>

                <div className="pm-preview-progress">
                  <span></span>
                </div>

                <div className="pm-preview-card-footer">
                  <div className="pm-avatar-stack">
                    <span>A</span>
                    <span>D</span>
                    <span>R</span>
                    <span>+2</span>
                  </div>
                  <span className="pm-preview-team-text">
                    5 members
                  </span>
                </div>
              </article>

              <article className="pm-preview-card pm-task-card">
                <div className="pm-floating-icon">✓</div>
                <div>
                  <span className="pm-preview-label">
                    TASK COMPLETED
                  </span>
                  <h4>Design review</h4>
                  <p>Completed successfully</p>
                </div>
              </article>

              <article className="pm-preview-card pm-deadline-card">
                <div className="pm-deadline-icon">◷</div>
                <div>
                  <span className="pm-preview-label">
                    UPCOMING DEADLINE
                  </span>
                  <h4>API Integration</h4>
                  <p>Due in 3 days</p>
                </div>
              </article>
            </div>
          </div>

          <div className="pm-tagline">
            PLAN <span>•</span>
            COLLABORATE <span>•</span>
            DELIVER
            <div></div>
          </div>
        </section>

        {/* RIGHT LOGIN SECTION */}
        <section className="pm-form-section">

          <button
            type="button"
            className="pm-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            <span aria-hidden="true">
              {theme === "dark" ? "☀" : "☾"}
            </span>
          </button>

          <div className="pm-form-content">

            <div className="pm-form-brand">
              <div className="pm-logo" aria-hidden="true">T</div>
              <h2>
                TechFlow <span>ERP</span>
              </h2>
            </div>

            <div className="pm-welcome">
              <div className="pm-welcome-icon" aria-hidden="true">
                ♟
              </div>

              <span>PROJECT MANAGER ACCESS</span>

              <h1>Welcome, Project Manager</h1>

              <p>
                Sign in to manage your projects and team.
              </p>
            </div>

            <form
              className="pm-login-form"
              onSubmit={handleLogin}
              aria-busy={loading}
            >
              <div className="pm-input-group">
                <label htmlFor="pm-email">
                  Email address
                </label>

                <div className="pm-input-box">
                  <span aria-hidden="true">✉</span>

                  <input
                    id="pm-email"
                    name="email"
                    type="email"
                    placeholder="projectmanager@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="pm-input-group">
                <label htmlFor="pm-password">
                  Password
                </label>

                <div className="pm-input-box">
                  <span aria-hidden="true">♙</span>

                  <input
                    id="pm-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className="pm-show-password"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    disabled={loading}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="pm-form-options">
                <label className="pm-remember-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) =>
                      setRememberMe(e.target.checked)
                    }
                    disabled={loading}
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="pm-forgot"
                  title="Password recovery is not configured yet"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div
                  className="pm-error-message"
                  role="alert"
                  aria-live="polite"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="pm-signin-button"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="pm-spinner"></span>
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>

            <div className="pm-or">
              <span></span>
              <span className="pm-or-text">SECURE WORKSPACE</span>
              <span></span>
            </div>

            <div className="pm-secure">
              <span aria-hidden="true">◆</span>
              Secure Project Manager Access
            </div>

            <p className="pm-workspace-text">
              Your projects, your people, one workspace.
            </p>

            <footer className="pm-footer">
              © 2026 TechFlow ERP. All rights reserved.
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}

export default Projectmanagerlogin;

