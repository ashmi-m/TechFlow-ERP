

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ProjectManagerReports.css";

const API_URL = "http://localhost:5000/api";

function ProjectManagerReports() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [search, setSearch] = useState("");

  const getAuth = () => {
    const token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  };

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getAuth();

      const [projectResponse, taskResponse] = await Promise.all([
        fetch(`${API_URL}/projects`, { headers }),
        fetch(`${API_URL}/tasks`, { headers }),
      ]);

      if (!projectResponse.ok || !taskResponse.ok) {
        throw new Error("Unable to load report data. Please login again.");
      }

    
const projectData = await projectResponse.json();
const taskData = await taskResponse.json();

const projectList = projectData.projects || [];
const taskList = taskData.tasks || [];

console.log("PROJECT DATA:", projectList);
console.log("TASK DATA:", taskList);

console.log(
  "PROJECT DETAILS:",
  JSON.stringify(
    projectList.map((project) => ({
      id: project._id,
      projectName: project.projectName,
      teamMembers: project.teamMembers?.map((employee) => ({
        id: employee._id,
        name: employee.name,
      })),
    })),
    null,
    2
  )
);

console.log(
  "TASK ASSIGNMENTS:",
  JSON.stringify(
    taskList.map((task) => ({
      taskName: task.taskName,
      assignedToId: task.assignedTo?._id,
      assignedToName: task.assignedTo?.name,
      projectId: task.project?._id,
    })),
    null,
    2
  )
);




      // Only tasks belonging to this Project Manager's projects
      const projectIds = new Set(
        projectList.map((project) => String(project._id))
      );

      const managerTasks = taskList.filter((task) => {
        const projectId =
          typeof task.project === "object"
            ? task.project?._id
            : task.project;

        return projectId && projectIds.has(String(projectId));
      });

      setProjects(projectList);
      setTasks(managerTasks);

      // Collect employees from project team members
      const employeeMap = new Map();

      projectList.forEach((project) => {
        (project.teamMembers || []).forEach((employee) => {
          if (employee?._id) {
            employeeMap.set(String(employee._id), employee);
          }
        });
      });

      setEmployees(Array.from(employeeMap.values()));
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const isWithinFilter = (dateValue) => {
    if (dateFilter === "all") return true;
    if (!dateValue) return false;

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return false;

    const now = new Date();
    const start = new Date(now);

    if (dateFilter === "today") {
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === "week") {
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === "month") {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    }

    return date >= start && date <= now;
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (dateFilter === "all") return true;

      // Task reports use createdAt for the selected date period
      return isWithinFilter(task.createdAt);
    });
  }, [tasks, dateFilter]);

  const stats = useMemo(() => {
    const total = filteredTasks.length;

    const completed = filteredTasks.filter(
      (task) => task.status === "Completed"
    ).length;

    const inProgress = filteredTasks.filter(
      (task) => task.status === "In Progress"
    ).length;

    const todo = filteredTasks.filter(
      (task) => task.status === "To Do"
    ).length;

    const overdue = filteredTasks.filter((task) => {
      if (!task.dueDate || task.status === "Completed") return false;

      const dueDate = new Date(task.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return !Number.isNaN(dueDate.getTime()) && dueDate < today;
    }).length;

    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      inProgress,
      todo,
      overdue,
      completionRate,
    };
  }, [filteredTasks]);

  const taskStatusData = [
    { label: "Completed", value: stats.completed, className: "completed" },
    { label: "In Progress", value: stats.inProgress, className: "progress" },
    { label: "To Do", value: stats.todo, className: "todo" },
  ];

  const projectPerformance = useMemo(() => {
    return projects.map((project) => {
      const projectTasks = filteredTasks.filter((task) => {
        const projectId =
          typeof task.project === "object"
            ? task.project?._id
            : task.project;

        return String(projectId) === String(project._id);
      });

      const completed = projectTasks.filter(
        (task) => task.status === "Completed"
      ).length;

      const progress =
        projectTasks.length > 0
          ? Math.round((completed / projectTasks.length) * 100)
          : 0;

      return {
        ...project,
        reportTotalTasks: projectTasks.length,
        reportCompletedTasks: completed,
        reportProgress: progress,
      };
    });
  }, [projects, filteredTasks]);

  const teamPerformance = useMemo(() => {
    return employees
      .map((employee) => {
        const employeeTasks = filteredTasks.filter((task) => {
          const employeeId =
            typeof task.assignedTo === "object"
              ? task.assignedTo?._id
              : task.assignedTo;

          return String(employeeId) === String(employee._id);
        });

        const completed = employeeTasks.filter(
          (task) => task.status === "Completed"
        ).length;

        const progress =
          employeeTasks.length > 0
            ? Math.round((completed / employeeTasks.length) * 100)
            : 0;

        return {
          ...employee,
          assigned: employeeTasks.length,
          completed,
          progress,
        };
      })
      .filter((employee) => {
        const query = search.toLowerCase();

        return (
          employee.name?.toLowerCase().includes(query) ||
          employee.designation?.toLowerCase().includes(query) ||
          employee.employeeId?.toLowerCase().includes(query)
        );
      });
  }, [employees, filteredTasks, search]);

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const exportCSV = () => {
    const rows = [
      ["Project Manager Report"],
      ["Generated", new Date().toLocaleString()],
      [],
      ["Task Statistics"],
      ["Total Tasks", stats.total],
      ["Completed Tasks", stats.completed],
      ["In Progress Tasks", stats.inProgress],
      ["To Do Tasks", stats.todo],
      ["Overdue Tasks", stats.overdue],
      [],
      ["Project Performance"],
      ["Project Name", "Project Code", "Status", "Total Tasks", "Completed Tasks", "Completion Rate"],
      ...projectPerformance.map((project) => [
        project.projectName,
        project.projectCode,
        project.status,
        project.reportTotalTasks,
        project.reportCompletedTasks,
        `${project.reportProgress}%`,
      ]),
      [],
      ["Team Productivity"],
      ["Employee", "Employee ID", "Designation", "Assigned Tasks", "Completed Tasks", "Completion Rate"],
      ...teamPerformance.map((employee) => [
        employee.name,
        employee.employeeId || "",
        employee.designation || "",
        employee.assigned,
        employee.completed,
        `${employee.progress}%`,
      ]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "TechFlow-Project-Manager-Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="pm-report-loading">
        <div className="pm-report-spinner"></div>
        <p>Preparing your reports...</p>
      </div>
    );
  }

  return (
    <div className="pm-report-page">
      <aside className="pm-report-sidebar">
        <div className="pm-report-brand">
          <div className="pm-report-brand-icon">T</div>
          <div>
            <h2>TechFlow</h2>
            <span>ENTERPRISE</span>
          </div>
        </div>

        <div className="pm-report-section-label">WORKSPACE</div>

        <nav className="pm-report-navigation">
          <button onClick={() => navigate("/project-manager/dashboard")}>
            <span>⌂</span> Dashboard
          </button>

          <button onClick={() => navigate("/project-manager/projects")}>
            <span>▦</span> My Projects
          </button>

          <button onClick={() => navigate("/project-manager/team")}>
            <span>♙</span> Team Members
          </button>

          <button onClick={() => navigate("/project-manager/tasks")}>
            <span>☷</span> Task Management
          </button>

          <button className="active">
            <span>▤</span> Reports
            <i></i>
          </button>
        </nav>

        <div className="pm-report-sidebar-bottom">
          <div className="pm-report-help">
            <span>✦</span>
            <div>
              <h4>Need assistance?</h4>
              <p>Manage your workspace efficiently.</p>
            </div>
          </div>

          <button
            className="pm-report-logout"
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              sessionStorage.removeItem("token");
              sessionStorage.removeItem("user");
              navigate("/project-manager/login");
            }}
          >
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="pm-report-main">
        <header className="pm-report-topbar">
          <div>
            <span>PROJECT MANAGER WORKSPACE</span>
            <h3>Reports & Analytics</h3>
          </div>

          <div className="pm-report-topbar-right">
            <span className="pm-report-online">
              <i></i> Online
            </span>
            <div className="pm-report-avatar">PM</div>
          </div>
        </header>

        <section className="pm-report-content">
          <div className="pm-report-heading">
            <div>
              <span className="pm-report-eyebrow">PERFORMANCE OVERVIEW</span>
              <h1>Reports & Analytics</h1>
              <p>
                Track project progress, task completion and team productivity.
              </p>
            </div>

            <button className="pm-report-export" onClick={exportCSV}>
              <span>↓</span> Export CSV
            </button>
          </div>

          {error && (
            <div className="pm-report-error">
              <span>!</span>
              <div>
                <strong>Unable to load reports</strong>
                <p>{error}</p>
              </div>
              <button onClick={fetchReportData}>Retry</button>
            </div>
          )}

          <div className="pm-report-filter-row">
            <div>
              <span className="pm-report-filter-label">REPORT PERIOD</span>
              <div className="pm-report-periods">
                {[
                  ["all", "All Time"],
                  ["today", "Today"],
                  ["week", "This Week"],
                  ["month", "This Month"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    className={dateFilter === value ? "selected" : ""}
                    onClick={() => setDateFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <span className="pm-report-updated">
              <i></i> Live database data
            </span>
          </div>

          <div className="pm-report-stats-grid">
            <div className="pm-report-stat-card">
              <div className="pm-report-stat-top">
                <span className="pm-report-stat-icon green">▦</span>
                <span className="pm-report-stat-caption">PROJECTS</span>
              </div>
              <h2>{projects.length}</h2>
              <p>Total assigned projects</p>
            </div>

            <div className="pm-report-stat-card">
              <div className="pm-report-stat-top">
                <span className="pm-report-stat-icon teal">☷</span>
                <span className="pm-report-stat-caption">TASKS</span>
              </div>
              <h2>{stats.total}</h2>
              <p>Tasks in selected period</p>
            </div>

            <div className="pm-report-stat-card">
              <div className="pm-report-stat-top">
                <span className="pm-report-stat-icon mint">✓</span>
                <span className="pm-report-stat-caption">COMPLETED</span>
              </div>
              <h2>{stats.completed}</h2>
              <p>{stats.completionRate}% completion rate</p>
            </div>

            <div className="pm-report-stat-card">
              <div className="pm-report-stat-top">
                <span className="pm-report-stat-icon amber">!</span>
                <span className="pm-report-stat-caption">OVERDUE</span>
              </div>
              <h2>{stats.overdue}</h2>
              <p>Pending past due date</p>
            </div>
          </div>

          <div className="pm-report-analytics-grid">
            <section className="pm-report-panel">
              <div className="pm-report-panel-heading">
                <div>
                  <span>WORK BREAKDOWN</span>
                  <h3>Task Status Analytics</h3>
                </div>
                <span className="pm-report-panel-icon">◉</span>
              </div>

              <div className="pm-report-status-list">
                {taskStatusData.map((item) => {
                  const percentage =
                    stats.total > 0
                      ? Math.round((item.value / stats.total) * 100)
                      : 0;

                  return (
                    <div className="pm-report-status-item" key={item.label}>
                      <div className="pm-report-status-info">
                        <span>
                          <i className={item.className}></i>
                          {item.label}
                        </span>
                        <strong>{item.value} ({percentage}%)</strong>
                      </div>

                      <div className="pm-report-status-track">
                        <div
                          className={`pm-report-status-fill ${item.className}`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pm-report-completion-box">
                <div>
                  <span>Overall completion</span>
                  <strong>{stats.completionRate}%</strong>
                </div>
                <div className="pm-report-completion-track">
                  <div style={{ width: `${stats.completionRate}%` }}></div>
                </div>
              </div>
            </section>

            <section className="pm-report-panel">
              <div className="pm-report-panel-heading">
                <div>
                  <span>PROJECT OVERVIEW</span>
                  <h3>Project Performance</h3>
                </div>
                <span className="pm-report-panel-icon">▥</span>
              </div>

              {projectPerformance.length === 0 ? (
                <div className="pm-report-empty">
                  No projects available.
                </div>
              ) : (
                <div className="pm-report-project-list">
                  {projectPerformance.map((project) => (
                    <div className="pm-report-project-item" key={project._id}>
                      <div className="pm-report-project-info">
                        <div>
                          <strong>{project.projectName}</strong>
                          <span>{project.projectCode}</span>
                        </div>
                        <b>{project.reportProgress}%</b>
                      </div>

                      <div className="pm-report-project-track">
                        <div
                          style={{ width: `${project.reportProgress}%` }}
                        ></div>
                      </div>

                      <div className="pm-report-project-meta">
                        <span>
                          {project.reportCompletedTasks} of{" "}
                          {project.reportTotalTasks} tasks completed
                        </span>
                        <span>{project.status || "—"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="pm-report-panel pm-report-team-panel">
            <div className="pm-report-panel-heading pm-report-team-heading">
              <div>
                <span>PEOPLE ANALYTICS</span>
                <h3>Team Productivity</h3>
                <p>Task completion across your project team.</p>
              </div>

              <div className="pm-report-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search team members..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            {teamPerformance.length === 0 ? (
              <div className="pm-report-empty">
                No team member data available.
              </div>
            ) : (
              <div className="pm-report-table-wrap">
                <table className="pm-report-table">
                  <thead>
                    <tr>
                      <th>TEAM MEMBER</th>
                      <th>DESIGNATION</th>
                      <th>ASSIGNED TASKS</th>
                      <th>COMPLETED</th>
                      <th>PRODUCTIVITY</th>
                    </tr>
                  </thead>

                  <tbody>
                    {teamPerformance.map((employee) => (
                      <tr key={employee._id}>
                        <td>
                          <div className="pm-report-employee">
                            <div className="pm-report-employee-avatar">
                              {employee.name?.charAt(0)?.toUpperCase() || "E"}
                            </div>
                            <div>
                              <strong>{employee.name}</strong>
                              <span>{employee.employeeId || employee.email}</span>
                            </div>
                          </div>
                        </td>

                        <td>{employee.designation || "—"}</td>
                        <td>{employee.assigned}</td>
                        <td>{employee.completed}</td>

                        <td>
                          <div className="pm-report-productivity">
                            <div className="pm-report-productivity-track">
                              <div
                                style={{ width: `${employee.progress}%` }}
                              ></div>
                            </div>
                            <strong>{employee.progress}%</strong>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="pm-report-footer">
            <span>TechFlow ERP · Project Manager Reports</span>
            <span>Version 1.0.1</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

export default ProjectManagerReports;
