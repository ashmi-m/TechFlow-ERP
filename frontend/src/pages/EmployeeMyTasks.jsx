
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./EmployeeMyTasks.css";

const API_URL = "http://localhost:5000/api";
const TASK_API = `${API_URL}/tasks`;
const COLLAB_API = `${API_URL}/task-collaboration`;

const EmployeeMyTasks = () => {
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [projectFilter, setProjectFilter] = useState("All Projects");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [priorityFilter, setPriorityFilter] = useState("All Priorities");
  const [dueFilter, setDueFilter] = useState("All Due Dates");

  const [selectedTask, setSelectedTask] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Task collaboration state
  const [resources, setResources] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [submissionDescription, setSubmissionDescription] = useState("");
  const [submissionLink, setSubmissionLink] = useState("");

  const tasksPerPage = 8;

  // -------------------------------------------------------
  // AUTH HELPERS
  // -------------------------------------------------------

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const getEmployee = () => {
    try {
      const storedUser =
        localStorage.getItem("user") ||
        sessionStorage.getItem("user");

      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  };

  const authHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
  });

  const parseResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  };

  // -------------------------------------------------------
  // DATE HELPERS
  // -------------------------------------------------------

  const formatDate = (date) => {
    if (!date) return "Not set";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const isOverdue = (task) => {
    if (!task?.dueDate || task.status === "Completed") {
      return false;
    }

    const dueDate = new Date(task.dueDate);
    const today = new Date();

    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return dueDate < today;
  };

  // -------------------------------------------------------
  // FETCH EMPLOYEE TASKS
  // -------------------------------------------------------

  const fetchTasks = async () => {
    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        await Swal.fire({
          icon: "warning",
          title: "Login Required",
          text: "Please login to view your tasks.",
        });

        navigate("/employee/login");
        return;
      }

      const response = await fetch(`${TASK_API}/my-tasks`, {
        headers: authHeaders(),
      });

      const data = await parseResponse(response);

      setTasks(data.tasks || []);
      setEmployee(data.employee || getEmployee());
    } catch (error) {
      console.error("Fetch Tasks Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Load Tasks",
        text: error.message || "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------
  // FETCH EMPLOYEE SUBMISSIONS
  // -------------------------------------------------------

  const fetchMySubmissions = async () => {
    try {
      const response = await fetch(
        `${COLLAB_API}/my-submissions`,
        {
          headers: authHeaders(),
        }
      );

      const data = await parseResponse(response);
      setSubmissions(data.submissions || []);
    } catch (error) {
      console.error("Fetch Submissions Error:", error);
    }
  };

  useEffect(() => {
    setEmployee(getEmployee());
    fetchTasks();
    fetchMySubmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------------------------------------------
  // FETCH RESOURCES FOR SELECTED TASK
  // -------------------------------------------------------

  useEffect(() => {
    if (!selectedTask?._id) {
      setResources([]);
      return;
    }

    let active = true;

    const fetchResources = async () => {
      try {
        setWorkspaceLoading(true);

        const response = await fetch(
          `${COLLAB_API}/my-resources/${selectedTask._id}`,
          {
            headers: authHeaders(),
          }
        );

        const data = await parseResponse(response);

        if (active) {
          setResources(data.resources || []);
        }
      } catch (error) {
        console.error("Fetch Resources Error:", error);

        if (active) {
          setResources([]);
        }
      } finally {
        if (active) {
          setWorkspaceLoading(false);
        }
      }
    };

    fetchResources();

    return () => {
      active = false;
    };
  }, [selectedTask?._id]);

  // -------------------------------------------------------
  // SELECTED TASK SUBMISSION
  // -------------------------------------------------------

 const selectedTaskSubmissions = useMemo(() => {
  if (!selectedTask) return [];

  return submissions
    .filter((submission) => {
      const submittedTask =
        submission.task?._id || submission.task;

      return String(submittedTask) === String(selectedTask._id);
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    );
}, [selectedTask, submissions]);

// Latest submission
const selectedSubmission = selectedTaskSubmissions[0] || null;

// Employee can submit again only when changes are requested
const canResubmit =
  !selectedSubmission ||
  selectedSubmission.reviewStatus === "Changes Requested";

  // -------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------

  const totalTasks = tasks.length;

  const todoTasks = tasks.filter(
    (task) => task.status === "To Do"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const overdueTasks = tasks.filter(isOverdue);

  const projects = useMemo(
    () => [
      ...new Set(
        tasks
          .map((task) => task.project?.projectName)
          .filter(Boolean)
      ),
    ],
    [tasks]
  );

  // -------------------------------------------------------
  // FILTER TASKS
  // -------------------------------------------------------

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const taskName = task.taskName?.toLowerCase() || "";
      const projectName =
        task.project?.projectName?.toLowerCase() || "";

      const searchValue = search.toLowerCase();

      const matchesSearch =
        taskName.includes(searchValue) ||
        projectName.includes(searchValue);

      const matchesProject =
        projectFilter === "All Projects" ||
        task.project?.projectName === projectFilter;

      const matchesStatus =
        statusFilter === "All Status" ||
        task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All Priorities" ||
        task.priority === priorityFilter;

      let matchesDueDate = true;

      if (dueFilter === "Overdue") {
        matchesDueDate = isOverdue(task);
      } else if (dueFilter === "Due Today") {
        if (!task.dueDate) {
          matchesDueDate = false;
        } else {
          const due = new Date(task.dueDate);
          const today = new Date();

          due.setHours(0, 0, 0, 0);
          today.setHours(0, 0, 0, 0);

          matchesDueDate = due.getTime() === today.getTime();
        }
      } else if (dueFilter === "Upcoming") {
        if (!task.dueDate || isOverdue(task)) {
          matchesDueDate = false;
        } else {
          const due = new Date(task.dueDate);
          const today = new Date();

          due.setHours(0, 0, 0, 0);
          today.setHours(0, 0, 0, 0);

          matchesDueDate = due > today;
        }
      }

      return (
        matchesSearch &&
        matchesProject &&
        matchesStatus &&
        matchesPriority &&
        matchesDueDate
      );
    });
  }, [
    tasks,
    search,
    projectFilter,
    statusFilter,
    priorityFilter,
    dueFilter,
  ]);

  // -------------------------------------------------------
  // PAGINATION
  // -------------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTasks.length / tasksPerPage)
  );

  const startIndex = (currentPage - 1) * tasksPerPage;

  const displayedTasks = filteredTasks.slice(
    startIndex,
    startIndex + tasksPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    projectFilter,
    statusFilter,
    priorityFilter,
    dueFilter,
  ]);

  // -------------------------------------------------------
  // UPDATE TASK STATUS
  // -------------------------------------------------------

  const handleStatusChange = async (taskId, newStatus) => {
    const task = tasks.find((item) => item._id === taskId);

    if (!task || task.status === newStatus) return;

    const result = await Swal.fire({
      title: "Update Task Status?",
      text: `Change "${task.taskName}" to ${newStatus}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Update",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#08785e",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(
        `${TASK_API}/my-tasks/${taskId}/status`,
        {
          method: "PUT",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await parseResponse(response);

      setTasks((previousTasks) =>
        previousTasks.map((item) =>
          item._id === taskId
            ? { ...item, status: data.task.status }
            : item
        )
      );

      setSelectedTask((previousTask) =>
        previousTask?._id === taskId
          ? { ...previousTask, status: data.task.status }
          : previousTask
      );

      Swal.fire({
        icon: "success",
        title: "Status Updated!",
        text: data.message,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Update Task Error:", error);

      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.message,
      });
    }
  };

  // -------------------------------------------------------
  // SUBMIT COMPLETED WORK
  // -------------------------------------------------------

  const handleSubmitWork = async (event) => {
    event.preventDefault();

    if (!selectedTask) return;
    if (!canResubmit) {
  Swal.fire({
    icon: "info",
    title: "Submission Not Available",
    text:
      selectedSubmission?.reviewStatus === "Approved"
        ? "Your work has already been approved."
        : "Your previous submission is waiting for Project Manager review.",
    confirmButtonColor: "#08785e",
  });

  return;
}

    if (
      !submissionDescription.trim() &&
      !submissionLink.trim()
    ) {
      Swal.fire({
        icon: "warning",
        title: "Submission Required",
        text: "Please enter a work description or an external link.",
      });
      return;
    }

    if (
      submissionLink.trim() &&
      !/^https?:\/\/.+/i.test(submissionLink.trim())
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Link",
        text: "Please enter a valid link starting with http:// or https://.",
      });
      return;
    }

    const result = await Swal.fire({
      title: "Submit Your Work?",
      text: "Your submission will be sent to the Project Manager for review.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Submit Work",
      cancelButtonText: "Review Again",
      confirmButtonColor: "#08785e",
    });

    if (!result.isConfirmed) return;

    try {
      setSubmitting(true);

      const response = await fetch(
        `${COLLAB_API}/submit/${selectedTask._id}`,
        {
          method: "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            description: submissionDescription.trim(),
            externalLink: submissionLink.trim(),
          }),
        }
      );

      const data = await parseResponse(response);

      await fetchMySubmissions();

      setSubmissionDescription("");
      setSubmissionLink("");

      Swal.fire({
        icon: "success",
        title: "Work Submitted!",
        text: data.message || "Your work has been submitted successfully.",
        confirmButtonColor: "#08785e",
      });
    } catch (error) {
      console.error("Submit Work Error:", error);

      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: error.message || "Unable to submit your work.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------------------------------------------
  // LOGOUT
  // -------------------------------------------------------

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to logout?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#08785e",
      confirmButtonText: "Yes, Logout",
    });

    if (result.isConfirmed) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/employee/login");
    }
  };

  // -------------------------------------------------------
  // UI HELPERS
  // -------------------------------------------------------

  const employeeName =
    employee?.name || employee?.email || "Employee";

  const getInitials = (name) =>
    (name || "Employee")
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();

  const getStatusClass = (status) => {
    if (status === "Completed") return "emt-completed";
    if (status === "In Progress") return "emt-progress";
    return "emt-todo";
  };

  const getPriorityClass = (priority) => {
    if (priority === "High") return "emt-high";
    if (priority === "Medium") return "emt-medium";
    return "emt-low";
  };

  const getReviewClass = (status) => {
    if (status === "Approved") return "emt-review-approved";
    if (status === "Changes Requested") {
      return "emt-review-changes";
    }
    return "emt-review-pending";
  };

  const clearFilters = () => {
    setSearch("");
    setProjectFilter("All Projects");
    setStatusFilter("All Status");
    setPriorityFilter("All Priorities");
    setDueFilter("All Due Dates");
  };

  const closeWorkspace = () => {
    setSelectedTask(null);
    setResources([]);
    setSubmissionDescription("");
    setSubmissionLink("");
  };

  // -------------------------------------------------------
  // MAIN UI
  // -------------------------------------------------------

  return (
    <div className="emt-page">

      {/* SIDEBAR */}
      <aside className="emt-sidebar">
        <div className="emt-brand">
          <div className="emt-brand-icon">TF</div>
          <div>
            <h3>TechFlow ERP</h3>
            <span>Manage • Build • Grow</span>
          </div>
        </div>

        <div className="emt-sidebar-label">WORKSPACE</div>

        <nav className="emt-navigation">
          <button
            onClick={() => navigate("/employee/dashboard")}
            className="emt-nav-item"
          >
            <span>▦</span>
            Dashboard
          </button>

          <button className="emt-nav-item active">
            <span>☷</span>
            My Tasks
            <span className="emt-nav-count">{totalTasks}</span>
          </button>

          <button
            onClick={() => navigate("/employee/projects")}
            className="emt-nav-item"
          >
            <span>▣</span>
            My Projects
          </button>

          <button
            onClick={() => navigate("/employee/notifications")}
            className="emt-nav-item"
          >
            <span>♧</span>
            Notifications
          </button>

          <button
            onClick={() => navigate("/employee/profile")}
            className="emt-nav-item"
          >
            <span>♙</span>
            My Profile
          </button>
        </nav>

        <div className="emt-sidebar-bottom">
          <div className="emt-tip-box">
            <span className="emt-tip-icon">✦</span>
            <div>
              <strong>Better Teams</strong>
              <p>
                Progress happens when great work meets teamwork.
              </p>
            </div>
          </div>

          <button className="emt-logout" onClick={handleLogout}>
            <span>↪</span>
            Logout
          </button>

          <div className="emt-sidebar-footer">
            <span>TechFlow ERP</span>
            <span className="emt-online">● Online</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="emt-main">

        {/* TOPBAR */}
        <header className="emt-topbar">
          <div className="emt-top-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search my tasks and projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="emt-top-profile">
            <button
              className="emt-notification-button"
              onClick={() =>
                navigate("/employee/notifications")
              }
              title="Notifications"
            >
              ♧
            </button>

            <div className="emt-avatar">
              {getInitials(employeeName)}
            </div>

            <div className="emt-profile-details">
              <strong>{employeeName}</strong>
              <span>Employee</span>
            </div>
          </div>
        </header>

        {/* PAGE HEADING */}
        <section className="emt-heading">
          <div>
            <div className="emt-breadcrumb">
              Dashboard <span>›</span> My Tasks
            </div>

            <h1>My Tasks</h1>

            <p>
              Stay focused, manage your assignments and deliver great work.
            </p>
          </div>

          <div className="emt-heading-actions">
            <span className="emt-date">
              ◷{" "}
              {new Date().toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>

            <button
              className="emt-refresh-button"
              onClick={() => {
                fetchTasks();
                fetchMySubmissions();
              }}
            >
              ↻ Refresh
            </button>
          </div>
        </section>

        {/* SUMMARY CARDS */}
        <section className="emt-summary-grid">
          <div className="emt-summary-card">
            <div className="emt-summary-top">
              <span>TOTAL TASKS</span>
              <span className="emt-summary-icon blue">▣</span>
            </div>
            <h2>{totalTasks}</h2>
            <p>Tasks assigned to you</p>
            <small>✦ Across {projects.length} projects</small>
          </div>

          <div className="emt-summary-card">
            <div className="emt-summary-top">
              <span>TO DO</span>
              <span className="emt-summary-icon gray">◷</span>
            </div>
            <h2>{todoTasks}</h2>
            <p>Pending tasks</p>
            <small>• Ready to start</small>
          </div>

          <div className="emt-summary-card">
            <div className="emt-summary-top">
              <span>IN PROGRESS</span>
              <span className="emt-summary-icon purple">↗</span>
            </div>
            <h2>{inProgressTasks}</h2>
            <p>Tasks actively working on</p>
            <small>✦ Active sprint work</small>
          </div>

          <div className="emt-summary-card">
            <div className="emt-summary-top">
              <span>COMPLETED</span>
              <span className="emt-summary-icon green">✓</span>
            </div>
            <h2>{completedTasks}</h2>
            <p>Successfully finished</p>
            <small>✓ Verified by task updates</small>
          </div>
        </section>

        {/* OVERDUE ALERT */}
        {overdueTasks.length > 0 && (
          <div className="emt-overdue-alert">
            <div>
              <span className="emt-alert-icon">!</span>
              <span>
                <strong>{overdueTasks.length} Overdue Task(s)</strong>
                &nbsp; Some assigned tasks have passed their due date.
              </span>
            </div>

            <button
              onClick={() => {
                setDueFilter("Overdue");
                setCurrentPage(1);
              }}
            >
              View Tasks →
            </button>
          </div>
        )}

        {/* FILTERS */}
        <section className="emt-filter-card">
          <div className="emt-filter-row">
            <div className="emt-search-field">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option>All Projects</option>
              {projects.map((project) => (
                <option key={project} value={project}>
                  {project}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option>All Status</option>
              <option>To Do</option>
              <option>In Progress</option>
              <option>Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option>All Priorities</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>

            <select
              value={dueFilter}
              onChange={(e) => setDueFilter(e.target.value)}
            >
              <option>All Due Dates</option>
              <option>Overdue</option>
              <option>Due Today</option>
              <option>Upcoming</option>
            </select>
          </div>

          <button className="emt-clear-filter" onClick={clearFilters}>
            Clear Filters
          </button>
        </section>

        {/* TASK TABLE */}
        <section className="emt-task-section">
          <div className="emt-task-heading">
            <div>
              <h3>
                All My Tasks
                <span className="emt-task-count">
                  {filteredTasks.length} Tasks
                </span>
              </h3>
            </div>

            <div className="emt-task-heading-actions">
              <button
                className="emt-outline-button"
                onClick={() => {
                  fetchTasks();
                  fetchMySubmissions();
                }}
              >
                ↻ Quick Status Update
              </button>

              <button
                className="emt-outline-button"
                onClick={() => {
                  if (filteredTasks.length > 0) {
                    setSelectedTask(filteredTasks[0]);
                  }
                }}
                disabled={filteredTasks.length === 0}
              >
                ◉ Preview Details
              </button>
            </div>
          </div>

          {loading ? (
            <div className="emt-loading">
              <div className="emt-spinner"></div>
              <p>Loading your tasks...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="emt-empty">
              <div>▤</div>
              <h3>No Tasks Found</h3>
              <p>No tasks match your search or filter.</p>
              <button onClick={clearFilters}>Clear Filters</button>
            </div>
          ) : (
            <div className="emt-table-wrapper">
              <table className="emt-table">
                <thead>
                  <tr>
                    <th>TASK NAME</th>
                    <th>PROJECT</th>
                    <th>PRIORITY</th>
                    <th>DUE DATE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {displayedTasks.map((task) => (
                    <tr key={task._id}>
                      <td>
                        <div className="emt-task-name">
                          <span
                            className={`emt-task-dot ${
                              task.priority === "High"
                                ? "dot-red"
                                : task.priority === "Medium"
                                ? "dot-orange"
                                : "dot-blue"
                            }`}
                          ></span>

                          <div>
                            <strong>{task.taskName}</strong>
                            <p>
                              {task.description ||
                                "No description available"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="emt-project-name">
                          {task.project?.projectName || "No Project"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`emt-priority ${getPriorityClass(
                            task.priority
                          )}`}
                        >
                          {task.priority || "Medium"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            isOverdue(task)
                              ? "emt-due-date overdue"
                              : "emt-due-date"
                          }
                        >
                          {formatDate(task.dueDate)}
                          {isOverdue(task) && <small>Overdue</small>}
                        </span>
                      </td>

                      <td>
                        <select
                          className={`emt-status-select ${getStatusClass(
                            task.status
                          )}`}
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(
                              task._id,
                              e.target.value
                            )
                          }
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>

                      <td>
                        <button
                          className="emt-action-button"
                          title="Open task workspace"
                          onClick={() => setSelectedTask(task)}
                        >
                          ⋯
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}
          {!loading && filteredTasks.length > 0 && (
            <div className="emt-pagination">
              <span>
                Showing {startIndex + 1}–
                {Math.min(
                  startIndex + tasksPerPage,
                  filteredTasks.length
                )}{" "}
                of {filteredTasks.length} tasks
              </span>

              <div className="emt-pagination-buttons">
                <button
                  disabled={currentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) => page - 1)
                  }
                >
                  Previous
                </button>

                <button className="emt-current-page">
                  {currentPage}
                </button>

                <button
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => page + 1)
                  }
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* TASK WORKSPACE MODAL */}
      {selectedTask && (
        <div
          className="emt-modal-overlay"
          onClick={closeWorkspace}
        >
          <div
            className="emt-modal emt-workspace-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* WORKSPACE HEADER */}
            <div className="emt-modal-header">
              <div>
                <span>TASK WORKSPACE</span>
                <h2>{selectedTask.taskName}</h2>
                <p className="emt-workspace-project">
                  {selectedTask.project?.projectName || "No Project"}
                  {selectedTask.project?.projectCode
                    ? ` · ${selectedTask.project.projectCode}`
                    : ""}
                </p>
              </div>

              <button onClick={closeWorkspace}>×</button>
            </div>

            <div className="emt-modal-body emt-workspace-body">

              {/* TASK OVERVIEW */}
              <section className="emt-workspace-section">
                <div className="emt-workspace-section-heading">
                  <div>
                    <span className="emt-section-eyebrow">
                      OVERVIEW
                    </span>
                    <h3>Task Information</h3>
                  </div>
                </div>

                <div className="emt-modal-badges">
                  <span
                    className={`emt-priority ${getPriorityClass(
                      selectedTask.priority
                    )}`}
                  >
                    {selectedTask.priority || "Medium"} Priority
                  </span>

                  <span
                    className={`emt-status-select ${getStatusClass(
                      selectedTask.status
                    )}`}
                  >
                    {selectedTask.status}
                  </span>
                </div>

                <div className="emt-workspace-info-grid">
                  <div className="emt-detail-item">
                    <label>Due Date</label>
                    <strong>{formatDate(selectedTask.dueDate)}</strong>
                  </div>

                  <div className="emt-detail-item">
                    <label>Estimated Hours</label>
                    <strong>
                      {selectedTask.estimatedHours
                        ? `${selectedTask.estimatedHours} Hours`
                        : "Not specified"}
                    </strong>
                  </div>
                </div>

                <div className="emt-detail-item">
                  <label>Task Description</label>
                  <p>
                    {selectedTask.description ||
                      "No description available."}
                  </p>
                </div>

                {isOverdue(selectedTask) && (
                  <div className="emt-modal-overdue">
                    This task is overdue. Please review your progress.
                  </div>
                )}

                <div className="emt-detail-item">
                  <label>Update Task Status</label>
                  <select
                    className="emt-modal-status"
                    value={selectedTask.status}
                    onChange={(e) =>
                      handleStatusChange(
                        selectedTask._id,
                        e.target.value
                      )
                    }
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </section>

              {/* SHARED RESOURCES */}
              <section className="emt-workspace-section">
                <div className="emt-workspace-section-heading">
                  <div>
                    <span className="emt-section-eyebrow">
                      PROJECT MANAGER
                    </span>
                    <h3>Shared Resources</h3>
                    <p>Reference materials for this assignment.</p>
                  </div>

                  <span className="emt-section-count">
                    {resources.length}
                  </span>
                </div>

                {workspaceLoading ? (
                  <div className="emt-workspace-message">
                    Loading resources...
                  </div>
                ) : resources.length === 0 ? (
                  <div className="emt-workspace-message">
                    No resources have been shared for this task yet.
                  </div>
                ) : (
                  <div className="emt-resource-list">
                    {resources.map((resource) => (
                      <div
                        className="emt-resource-card"
                        key={resource._id}
                      >
                        <div className="emt-resource-icon">↗</div>

                        <div className="emt-resource-content">
                          <strong>{resource.title}</strong>
                          <span>
                            {resource.resourceType || "Reference"}
                          </span>
                          {resource.description && (
                            <p>{resource.description}</p>
                          )}
                        </div>

                        {resource.url && (
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="emt-resource-link"
                          >
                            Open ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

{/* SUBMISSION REVIEW STATUS */}
<section className="emt-workspace-section">
  <div className="emt-workspace-section-heading">
    <div>
      <span className="emt-section-eyebrow">
        SUBMISSION TRACKER
      </span>
      <h3>Review Status</h3>
      <p>Track feedback and previous submissions from your Project Manager.</p>
    </div>

    <span className="emt-section-count">
      {selectedTaskSubmissions.length}
    </span>
  </div>

  {selectedSubmission ? (
    <>
      <div
        className={`emt-review-status ${getReviewClass(
          selectedSubmission.reviewStatus
        )}`}
      >
        <span className="emt-review-status-dot"></span>
        {selectedSubmission.reviewStatus || "Pending Review"}
      </div>

      {selectedSubmission.reviewComment && (
        <div className="emt-review-feedback">
          <label>Latest Manager Feedback</label>
          <p>{selectedSubmission.reviewComment}</p>
        </div>
      )}

      {selectedSubmission.externalLink && (
        <div className="emt-detail-item">
          <label>Latest Submitted Link</label>
          <a
            href={selectedSubmission.externalLink}
            target="_blank"
            rel="noopener noreferrer"
            className="emt-submission-link"
          >
            View submitted work ↗
          </a>
        </div>
      )}

      {selectedSubmission.description && (
        <div className="emt-detail-item">
          <label>Latest Submitted Description</label>
          <p>{selectedSubmission.description}</p>
        </div>
      )}

      {selectedTaskSubmissions.length > 1 && (
        <div className="emt-submission-history">
          <h4>Previous Submission History</h4>

          {selectedTaskSubmissions.map((submission, index) => (
            <div
              className="emt-history-item"
              key={submission._id}
            >
              <div>
                <strong>
                  Submission {selectedTaskSubmissions.length - index}
                </strong>
                <span>
                  {formatDate(submission.createdAt)}
                </span>
              </div>

              <span
                className={`emt-review-status ${getReviewClass(
                  submission.reviewStatus
                )}`}
              >
                {submission.reviewStatus || "Pending Review"}
              </span>

              {submission.reviewComment && (
                <p>{submission.reviewComment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  ) : (
    <div className="emt-workspace-message">
      You haven't submitted work for this task yet.
    </div>
  )}
</section>

{canResubmit ? (
  <form onSubmit={handleSubmitWork}>
    <div className="emt-submission-field">
      <label htmlFor="emt-submission-description">
        Work Description
      </label>

      <textarea
        id="emt-submission-description"
        rows="4"
        placeholder="Describe what you completed..."
        value={submissionDescription}
        onChange={(e) =>
          setSubmissionDescription(e.target.value)
        }
      />
    </div>

    <div className="emt-submission-field">
      <label htmlFor="emt-submission-link">
        GitHub / External Link
      </label>

      <input
        id="emt-submission-link"
        type="url"
        placeholder="https://github.com/your-project"
        value={submissionLink}
        onChange={(e) =>
          setSubmissionLink(e.target.value)
        }
      />
    </div>

    <div className="emt-submission-note">
      {selectedSubmission
        ? "Update your work based on the Project Manager's feedback and submit it again."
        : "You can provide a description, a link, or both."}
    </div>

    <button
      type="submit"
      className="emt-submit-button"
      disabled={submitting}
    >
      {submitting
        ? "Submitting..."
        : selectedSubmission
        ? "Resubmit Work →"
        : "Submit Work →"}
    </button>
  </form>
) : (
  <div className="emt-workspace-message">
    {selectedSubmission?.reviewStatus === "Approved"
      ? "Your work has been approved. No further submission is required."
      : "Your work is waiting for Project Manager review. You can submit again if changes are requested."}
  </div>
)}
            </div>

            <div className="emt-modal-footer">
              <button
                onClick={closeWorkspace}
                className="emt-modal-close"
              >
                Close Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeMyTasks;
