

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminLeaveManagement.css";
import Sidebar from "../components/Sidebar";
const API_URL = "http://localhost:5000/api/leaves";

function AdminLeaveManagement() {
  const navigate = useNavigate();

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  // FETCH ALL LEAVE REQUESTS
  const fetchLeaves = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/admin/all`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch leave requests.");
      }

      setLeaves(data.leaves || []);
    } catch (error) {
      console.error("Admin Leave Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Load Leaves",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  // STATISTICS
  const stats = useMemo(() => ({
    total: leaves.length,
    pending: leaves.filter((leave) => leave.status === "Pending").length,
    approved: leaves.filter((leave) => leave.status === "Approved").length,
    rejected: leaves.filter((leave) => leave.status === "Rejected").length,
  }), [leaves]);

  // FILTER LEAVES
  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const employee = leave.employee || {};

      const matchesStatus =
        selectedStatus === "All" ||
        leave.status === selectedStatus;

      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (employee.name || "").toLowerCase().includes(search) ||
        (employee.email || "").toLowerCase().includes(search) ||
        (employee.employeeId || "").toLowerCase().includes(search) ||
        (leave.leaveType || "").toLowerCase().includes(search);

      return matchesStatus && matchesSearch;
    });
  }, [leaves, selectedStatus, searchTerm]);

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // APPROVE OR REJECT LEAVE
  const handleReview = async (leave, status) => {
    const isApprove = status === "Approved";

    const result = await Swal.fire({
      title: isApprove ? "Approve Leave Request?" : "Reject Leave Request?",
      text: `${isApprove ? "Approve" : "Reject"} ${leave.employee?.name || "this employee"}'s ${leave.leaveType}?`,
      input: "textarea",
      inputLabel: "Admin Remarks (Optional)",
      inputPlaceholder: "Enter your remarks...",
      inputAttributes: {
        maxlength: 500,
      },
      showCancelButton: true,
      confirmButtonText: isApprove ? "Yes, Approve" : "Yes, Reject",
      cancelButtonText: "Cancel",
      confirmButtonColor: isApprove ? "#08785B" : "#DC5555",
      cancelButtonColor: "#777",
      inputValidator: (value) => {
        if (value && value.length > 500) {
          return "Remarks cannot exceed 500 characters.";
        }
      },
    });

    if (!result.isConfirmed) return;

    try {
      setReviewing(true);

      const response = await fetch(
        `${API_URL}/admin/review/${leave._id}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify({
            status,
            adminRemarks: result.value || "",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to review leave request.");
      }

      await Swal.fire({
        icon: "success",
        title: `Leave ${status}!`,
        text: data.message,
        confirmButtonColor: "#08785B",
      });

      await fetchLeaves();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Review Failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setReviewing(false);
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign Out?",
      text: "Are you sure you want to leave your workspace?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sign Out",
      cancelButtonText: "Stay Here",
      confirmButtonColor: "#08785B",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/");
    }
  };

  return (
    <div className="alm-layout">

     
     {/* REUSABLE ADMIN SIDEBAR */}
<Sidebar
  role="admin"
  activeMenu="Leave Management"
  onLogout={handleLogout}
/>

      {/* MAIN CONTENT */}
      <main className="alm-main">

        <header className="alm-topbar">
          <p>Workspace <span>/ Leave Management</span></p>

          <div className="alm-admin">
            <div className="alm-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>Admin Portal</span>
            </div>
          </div>
        </header>

        <div className="alm-content">

          {/* HEADING */}
          <section className="alm-heading">
            <div>
              <span>PEOPLE MANAGEMENT</span>
              <h1>Leave Management</h1>
              <p>
                Review employee leave applications and manage approval requests.
              </p>
            </div>

            <button
              className="alm-refresh"
              onClick={fetchLeaves}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </section>

          {/* STATISTICS */}
          <section className="alm-stats">
            <div className="alm-stat-card">
              <span>Total Requests</span>
              <h2>{stats.total}</h2>
              <small>All leave applications</small>
            </div>

            <div className="alm-stat-card pending">
              <span>Pending</span>
              <h2>{stats.pending}</h2>
              <small>Awaiting your review</small>
            </div>

            <div className="alm-stat-card approved">
              <span>Approved</span>
              <h2>{stats.approved}</h2>
              <small>Approved requests</small>
            </div>

            <div className="alm-stat-card rejected">
              <span>Rejected</span>
              <h2>{stats.rejected}</h2>
              <small>Rejected requests</small>
            </div>
          </section>

          {/* FILTERS */}
          <section className="alm-filter-card">
            <div>
              <h3>Leave Requests</h3>
              <p>Search and review employee applications.</p>
            </div>

            <div className="alm-filters">
              <input
                type="search"
                placeholder="Search employee or leave type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </section>

          {/* TABLE */}
          <section className="alm-table-card">
            <div className="alm-table-heading">
              <div>
                <h3>Employee Leave Applications</h3>
                <p>{filteredLeaves.length} requests found</p>
              </div>

              <span>LIVE DATA</span>
            </div>

            <div className="alm-table-wrapper">
              <table className="alm-table">
                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>LEAVE TYPE</th>
                    <th>LEAVE DATES</th>
                    <th>DAYS</th>
                    <th>REASON</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="alm-message">
                        Loading leave requests...
                      </td>
                    </tr>
                  ) : filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="alm-message">
                        No leave requests found.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((leave) => (
                      <tr key={leave._id}>
                        <td>
                          <div className="alm-employee">
                            <div className="alm-employee-avatar">
                              {(leave.employee?.name || "E")
                                .charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <strong>
                                {leave.employee?.name || "Unknown"}
                              </strong>
                              <small>
                                {leave.employee?.employeeId || leave.employee?.email || "—"}
                              </small>
                              <small>
                                {leave.employee?.department || "No Department"}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>{leave.leaveType}</td>

                        <td>
                          <div className="alm-date">
                            <strong>{formatDate(leave.startDate)}</strong>
                            <small>to {formatDate(leave.endDate)}</small>
                          </div>
                        </td>

                        <td>{leave.totalDays}</td>

                        <td>
                          <span className="alm-reason" title={leave.reason}>
                            {leave.reason}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`alm-status ${(
                              leave.status || ""
                            ).toLowerCase()}`}
                          >
                            {leave.status}
                          </span>
                        </td>

                        <td>
                          {leave.status === "Pending" ? (
                            <div className="alm-actions">
                              <button
                                className="alm-approve"
                                disabled={reviewing}
                                onClick={() => handleReview(leave, "Approved")}
                              >
                                Approve
                              </button>

                              <button
                                className="alm-reject"
                                disabled={reviewing}
                                onClick={() => handleReview(leave, "Rejected")}
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="alm-no-action">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <footer className="alm-table-footer">
              TechFlow ERP · Leave Management
            </footer>
          </section>

        </div>
      </main>
    </div>
  );
}

export default AdminLeaveManagement;