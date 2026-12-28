


import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./EmployeeMyLeave.css";

const API_BASE = "http://localhost:5000/api/leaves";
const BALANCE_API = "http://localhost:5000/api/leave-balances";
const LEAVE_TYPES = [
  "Casual Leave",
  "Sick Leave",
  "Annual Leave",
  "Unpaid Leave",
  "Other",
];

function EmployeeMyLeave() {
  const navigate = useNavigate();

  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
const [balanceLoading, setBalanceLoading] = useState(true);
const [balanceError, setBalanceError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    leaveType: "Casual Leave",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const user =
    JSON.parse(localStorage.getItem("user") || "null") ||
    JSON.parse(sessionStorage.getItem("user") || "null");

  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const employeeName = user?.name || "Employee";

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  // Fetch employee leave requests
  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE}/my-leaves`, {
        method: "GET",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch leave requests.");
      }

      setLeaves(Array.isArray(data) ? data : data.leaves || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };
  // Fetch employee leave balances
const fetchBalances = async () => {
  try {
    setBalanceLoading(true);
    setBalanceError("");

const response = await fetch(`${BALANCE_API}/my`, {
      method: "GET",
      headers: getHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch leave balances.");
    }

    setBalances(Array.isArray(data.balances) ? data.balances : []);
  } catch (err) {
    setBalanceError(err.message || "Unable to load leave balances.");
  } finally {
    setBalanceLoading(false);
  }
};

 useEffect(() => {
  if (!token) {
    navigate("/employee/login");
    return;
  }

  fetchLeaves();
  fetchBalances();
}, []);

  // Form input handler
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Submit leave request
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Information",
        text: "Please complete all the required fields.",
      });
      return;
    }

    if (form.endDate < form.startDate) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Date Range",
        text: "End date cannot be earlier than start date.",
      });
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_BASE}/apply`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit leave request.");
      }

      await Swal.fire({
        icon: "success",
        title: "Request Submitted!",
        text: "Your leave request has been submitted for Admin approval.",
        confirmButtonColor: "#08785e",
      });

      setForm({
        leaveType: "Casual Leave",
        startDate: "",
        endDate: "",
        reason: "",
      });

      fetchLeaves();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: err.message,
        confirmButtonColor: "#08785e",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel pending request
  const handleCancel = async (leaveId) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Cancel Leave Request?",
      text: "Are you sure you want to cancel this request?",
      showCancelButton: true,
      confirmButtonText: "Yes, Cancel",
      cancelButtonText: "Keep Request",
      confirmButtonColor: "#c94b45",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(`${API_BASE}/cancel/${leaveId}`, {
        method: "PUT",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel request.");
      }

      await Swal.fire({
        icon: "success",
        title: "Request Cancelled",
        text: "Your leave request has been cancelled.",
        confirmButtonColor: "#08785e",
      });

      fetchLeaves();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Cancellation Failed",
        text: err.message,
      });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/employee/login");
  };

  const getStatusClass = (status) => {
    return (status || "pending").toLowerCase();
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const totalRequests = leaves.length;
  const pendingCount = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;
  const approvedCount = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;
  const rejectedCount = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  return (
    <div className="ea-layout el-layout">
      {/* SIDEBAR */}
      <aside className="ea-sidebar">
        <div className="ea-brand">
          <div className="ea-brand-icon">T</div>
          <div>
            <h2>TechFlow ERP</h2>
            <span>EMPLOYEE PORTAL</span>
          </div>
        </div>

        <div className="ea-sidebar-menu">
          <p className="ea-menu-label">WORKSPACE</p>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/dashboard")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/projects")}
          >
            <span>▤</span> My Projects
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/tasks")}
          >
            <span>✓</span> My Tasks
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/attendance")}
          >
            <span>◷</span> My Attendance
          </button>

          <button
            className="ea-nav-item active"
            onClick={() => navigate("/employee/leave")}
          >
            <span>▣</span> My Leave
          </button>

          <button
            className="ea-nav-item"
            onClick={() => navigate("/employee/profile")}
          >
            <span>◉</span> My Profile
          </button>
        </div>

        <div className="ea-sidebar-bottom">
          <button className="ea-nav-item" onClick={handleLogout}>
            <span>↪</span> Logout
          </button>

          <div className="ea-sidebar-version">
            TechFlow ERP · Employee Workspace
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ea-main">
        <header className="ea-topbar">
          <p className="ea-breadcrumb">
            Employee Portal <span>/ My Leave</span>
          </p>

          <div className="ea-topbar-user">
            <div className="ea-user-avatar">
              {employeeName.charAt(0).toUpperCase()}
            </div>

            <div>
              <h4>{employeeName}</h4>
              <span>Employee</span>
            </div>
          </div>
        </header>

        <div className="ea-content el-content">
          {/* PAGE HEADING */}
          <section className="ea-page-heading">
            <div>
              <span className="ea-page-eyebrow">TIME OFF MANAGEMENT</span>
              <h1>My Leave</h1>
              <p>
                Apply for leave, track your requests and stay updated on
                approval status.
              </p>
            </div>

            <div className="ea-current-date">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
          </section>

                    {/* LEAVE BALANCE SECTION */}
          <section className="elb-section">
            <div className="elb-heading">
              <div>
                <span className="elb-eyebrow">YOUR LEAVE OVERVIEW</span>
                <h2>My Leave Balance</h2>
                <p>
                  Track your annual allowances, used days and remaining leave.
                </p>
              </div>

              <button
                className="elb-refresh"
                onClick={fetchBalances}
                disabled={balanceLoading}
              >
                ↻ {balanceLoading ? "Loading..." : "Refresh"}
              </button>
            </div>

            {balanceError && (
              <div className="ea-error">
                <span>{balanceError}</span>
                <button onClick={fetchBalances}>Retry</button>
              </div>
            )}

            {balanceLoading ? (
              <div className="elb-loading">
                Loading your leave balances...
              </div>
            ) : (
              <div className="elb-grid">
                {["Casual Leave", "Sick Leave", "Annual Leave"].map((type) => {
                  const balance = balances.find(
                    (item) => item.leaveType === type
                  );

                  const total = balance?.totalAllowance ?? 0;
                  const used = balance?.used ?? 0;
                  const available = balance?.available ?? 0;

                  const percentage =
                    total > 0 ? Math.min((used / total) * 100, 100) : 0;

                  return (
                    <div className="elb-card" key={type}>
                      <div className="elb-card-top">
                        <div>
                          <span className="elb-card-label">
                            LEAVE CATEGORY
                          </span>
                          <h3>{type}</h3>
                        </div>

                        <span className="elb-card-icon">
                          {type === "Casual Leave"
                            ? "☀"
                            : type === "Sick Leave"
                            ? "✚"
                            : "▣"}
                        </span>
                      </div>

                      <div className="elb-available">
                        <h2>{available}</h2>
                        <span>Days Available</span>
                      </div>

                      <div className="elb-progress-track">
                        <div
                          className="elb-progress-fill"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <div className="elb-card-footer">
                        <span>Used: {used} days</span>
                        <span>Total: {total} days</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="ea-error">
              <span>{error}</span>
              <button onClick={fetchLeaves}>Retry</button>
            </div>
          )}


          {/* STATISTICS */}
          <section className="ea-stats-grid">
            <div className="ea-stat-card">
              <div className="ea-stat-icon">▤</div>
              <div>
                <span>Total Requests</span>
                <h2>{totalRequests}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">◷</div>
              <div>
                <span>Pending</span>
                <h2>{pendingCount}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">✓</div>
              <div>
                <span>Approved</span>
                <h2>{approvedCount}</h2>
              </div>
            </div>

            <div className="ea-stat-card">
              <div className="ea-stat-icon">×</div>
              <div>
                <span>Rejected</span>
                <h2>{rejectedCount}</h2>
              </div>
            </div>
          </section>

          {/* APPLY FOR LEAVE */}
          <section className="el-form-card">
            <div className="ea-section-header">
              <div>
                <h2>Apply for Leave</h2>
                <p>Submit a new leave request for Admin review.</p>
              </div>
              <span className="el-form-icon">＋</span>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="el-form-group">
                <label>Leave Type</label>

                <div className="el-type-grid">
                  {LEAVE_TYPES.map((type) => (
                    <button
                      type="button"
                      key={type}
                      className={`el-type-option ${
                        form.leaveType === type ? "selected" : ""
                      }`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          leaveType: type,
                        }))
                      }
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="el-date-grid">
                <div className="el-form-group">
                  <label htmlFor="startDate">Start Date</label>
                  <input
                    id="startDate"
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    min={new Date().toLocaleDateString("en-CA")}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="el-form-group">
                  <label htmlFor="endDate">End Date</label>
                  <input
                    id="endDate"
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    min={form.startDate || new Date().toLocaleDateString("en-CA")}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="el-form-group">
                <label htmlFor="reason">Reason for Leave</label>
                <textarea
                  id="reason"
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Briefly explain the reason for your leave..."
                  maxLength={500}
                  rows={4}
                  required
                />
                <small>{form.reason.length}/500 characters</small>
              </div>

              <div className="el-form-footer">
                <p>
                  Your request will remain pending until reviewed by Admin.
                </p>

                <button
                  type="submit"
                  className="el-submit-button"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Leave Request →"}
                </button>
              </div>
            </form>
          </section>

          {/* LEAVE HISTORY */}
          <section className="ea-history-card el-history-card">
            <div className="ea-section-header">
              <div>
                <h2>Leave History</h2>
                <p>Track all your submitted leave requests.</p>
              </div>

              <button
                className="el-refresh-button"
                onClick={fetchLeaves}
                disabled={loading}
              >
                ↻ Refresh
              </button>
            </div>

            {loading ? (
              <div className="ea-loading">Loading your leave requests...</div>
            ) : leaves.length === 0 ? (
              <div className="ea-empty-state">
                <div>▤</div>
                <h3>No Leave Requests Yet</h3>
                <p>Your submitted leave requests will appear here.</p>
              </div>
            ) : (
              <div className="ea-table-wrapper">
                <table className="ea-history-table el-history-table">
                  <thead>
                    <tr>
                      <th>LEAVE TYPE</th>
                      <th>START DATE</th>
                      <th>END DATE</th>
                      <th>DAYS</th>
                      <th>STATUS</th>
                      <th>ADMIN REMARKS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>

                  <tbody>
                    {leaves.map((leave) => (
                      <tr key={leave._id}>
                        <td>{leave.leaveType}</td>
                        <td>{formatDate(leave.startDate)}</td>
                        <td>{formatDate(leave.endDate)}</td>
                        <td>{leave.totalDays}</td>
                        <td>
                          <span
                            className={`el-status-badge ${getStatusClass(
                              leave.status
                            )}`}
                          >
                            {leave.status}
                          </span>
                        </td>
                        <td>{leave.adminRemarks || "—"}</td>
                        <td>
                          {leave.status === "Pending" ? (
                            <button
                              className="el-cancel-button"
                              onClick={() => handleCancel(leave._id)}
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="el-no-action">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="el-footer-note">
            <strong>Leave policy:</strong> All leave requests are subject to
            Admin approval. You can cancel a request while its status is
            Pending. Contact your Admin if you need clarification.
          </div>
        </div>
      </main>
    </div>
  );
}

export default EmployeeMyLeave;