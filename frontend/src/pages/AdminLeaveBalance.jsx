


import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./AdminLeaveBalance.css";
import Sidebar from "../components/Sidebar";

const API_URL = "http://localhost:5000/api/leave-balances";

function AdminLeaveBalance() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");

  const [year, setYear] = useState(new Date().getFullYear());

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  // =====================================
  // FETCH EMPLOYEE LEAVE BALANCES
  // =====================================
  const fetchBalances = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/admin/all?year=${year}`,
        {
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch leave balances."
        );
      }

      setEmployees(data.employees || []);
    } catch (error) {
      console.error("Leave Balance Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Load Balances",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  // =====================================
  // DEPARTMENT OPTIONS
  // =====================================
  const departments = useMemo(() => {
    return [
      "All",
      ...new Set(
        employees
          .map((item) => item.employee?.department)
          .filter(Boolean)
      ),
    ];
  }, [employees]);

  // =====================================
  // FILTER EMPLOYEES
  // =====================================
  const filteredEmployees = useMemo(() => {
    return employees.filter((item) => {
      const employee = item.employee || {};
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (employee.name || "").toLowerCase().includes(search) ||
        (employee.employeeId || "").toLowerCase().includes(search) ||
        (employee.email || "").toLowerCase().includes(search);

      const matchesDepartment =
        selectedDepartment === "All" ||
        employee.department === selectedDepartment;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, searchTerm, selectedDepartment]);

  // =====================================
  // OVERALL STATISTICS
  // =====================================
  const stats = useMemo(() => {
    let totalAllowance = 0;
    let totalUsed = 0;
    let totalAvailable = 0;

    employees.forEach((item) => {
      item.balances?.forEach((balance) => {
        totalAllowance += balance.totalAllowance;
        totalUsed += balance.used;
        totalAvailable += balance.available;
      });
    });

    return {
      employees: employees.length,
      totalAllowance,
      totalUsed,
      totalAvailable,
    };
  }, [employees]);

  // =====================================
  // GET BALANCE BY TYPE
  // =====================================
  const getBalance = (item, leaveType) => {
    return (
      item.balances?.find(
        (balance) => balance.leaveType === leaveType
      ) || {
        totalAllowance: 0,
        used: 0,
        available: 0,
      }
    );
  };

  // =====================================
  // EDIT EMPLOYEE LEAVE ALLOWANCE
  // =====================================
  const handleEditAllowance = async (item) => {
    const employee = item.employee;

    const casual = getBalance(item, "Casual Leave");
    const sick = getBalance(item, "Sick Leave");
    const annual = getBalance(item, "Annual Leave");

    const result = await Swal.fire({
      title: "Update Leave Allowances",
      html: `
        <div style="text-align:left; margin-top:15px;">
          <p style="font-weight:600; margin-bottom:18px;">
            ${employee.name}
          </p>

          <label style="display:block; margin-bottom:6px;">
            Casual Leave (Days)
          </label>
          <input
            id="casualAllowance"
            type="number"
            min="0"
            max="365"
            value="${casual.totalAllowance}"
            class="swal2-input"
            style="width:85%; margin:0 0 15px;"
          />

          <label style="display:block; margin-bottom:6px;">
            Sick Leave (Days)
          </label>
          <input
            id="sickAllowance"
            type="number"
            min="0"
            max="365"
            value="${sick.totalAllowance}"
            class="swal2-input"
            style="width:85%; margin:0 0 15px;"
          />

          <label style="display:block; margin-bottom:6px;">
            Annual Leave (Days)
          </label>
          <input
            id="annualAllowance"
            type="number"
            min="0"
            max="365"
            value="${annual.totalAllowance}"
            class="swal2-input"
            style="width:85%; margin:0;"
          />
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save Changes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#08785B",
      preConfirm: () => {
        const casualValue = document.getElementById(
          "casualAllowance"
        ).value;

        const sickValue = document.getElementById(
          "sickAllowance"
        ).value;

        const annualValue = document.getElementById(
          "annualAllowance"
        ).value;

        const values = [casualValue, sickValue, annualValue];

        if (values.some((value) => value.trim() === "")) {
          Swal.showValidationMessage(
            "Please enter all leave allowances."
          );
          return false;
        }

        const allowances = {
          "Casual Leave": Number(casualValue),
          "Sick Leave": Number(sickValue),
          "Annual Leave": Number(annualValue),
        };

        if (
          Object.values(allowances).some(
            (value) =>
              !Number.isFinite(value) ||
              value < 0 ||
              value > 365
          )
        ) {
          Swal.showValidationMessage(
            "Allowances must be between 0 and 365 days."
          );
          return false;
        }

        return allowances;
      },
    });

    if (!result.isConfirmed) return;

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/admin/${employee._id}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify({
            year,
            allowances: result.value,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update allowances."
        );
      }

      await Swal.fire({
        icon: "success",
        title: "Allowances Updated!",
        text: data.message,
        confirmButtonColor: "#08785B",
      });

      await fetchBalances();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.message,
        confirmButtonColor: "#08785B",
      });
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // LOGOUT
  // =====================================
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

  // =====================================
  // RENDER
  // =====================================
  return (
    <div className="alb-layout">

      <Sidebar
        role="admin"
        activeMenu="Leave Balance"
        onLogout={handleLogout}
      />

      <main className="alb-main">

        {/* TOPBAR */}
        <header className="alb-topbar">
          <p>
            Workspace <span>/ Leave Balance</span>
          </p>

          <div className="alb-admin">
            <div className="alb-avatar">A</div>

            <div>
              <strong>Administrator</strong>
              <span>Admin Portal</span>
            </div>
          </div>
        </header>

        <div className="alb-content">

          {/* PAGE HEADING */}
          <section className="alb-heading">
            <div>
              <span>PEOPLE MANAGEMENT</span>

              <h1>Leave Balance</h1>

              <p>
                Monitor employee leave allowances, usage and
                available balances.
              </p>
            </div>

            <div className="alb-heading-actions">
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {[year - 1, year, year + 1].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <button
                className="alb-refresh"
                onClick={fetchBalances}
                disabled={loading}
              >
                ↻ Refresh
              </button>
            </div>
          </section>

          {/* STATISTICS */}
          <section className="alb-stats">

            <div className="alb-stat-card">
              <span>Total Employees</span>
              <h2>{stats.employees}</h2>
              <small>Active employees</small>
            </div>

            <div className="alb-stat-card">
              <span>Total Allowance</span>
              <h2>{stats.totalAllowance}</h2>
              <small>Allocated leave days</small>
            </div>

            <div className="alb-stat-card used">
              <span>Leave Used</span>
              <h2>{stats.totalUsed}</h2>
              <small>Approved leave days</small>
            </div>

            <div className="alb-stat-card available">
              <span>Available Balance</span>
              <h2>{stats.totalAvailable}</h2>
              <small>Remaining leave days</small>
            </div>

          </section>

          {/* FILTERS */}
          <section className="alb-filter-card">

            <div>
              <h3>Employee Leave Balances</h3>
              <p>
                View and manage annual leave allowances.
              </p>
            </div>

            <div className="alb-filters">

              <input
                type="search"
                placeholder="Search employee or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                value={selectedDepartment}
                onChange={(e) =>
                  setSelectedDepartment(e.target.value)
                }
              >
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department === "All"
                      ? "All Departments"
                      : department}
                  </option>
                ))}
              </select>

            </div>

          </section>

          {/* EMPLOYEE BALANCE TABLE */}
          <section className="alb-table-card">

            <div className="alb-table-heading">
              <div>
                <h3>Annual Leave Overview</h3>
                <p>
                  {filteredEmployees.length} employees found
                </p>
              </div>

              <span>LIVE DATA</span>
            </div>

            <div className="alb-table-wrapper">

              <table className="alb-table">

                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>CASUAL LEAVE</th>
                    <th>SICK LEAVE</th>
                    <th>ANNUAL LEAVE</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td colSpan="5" className="alb-message">
                        Loading employee balances...
                      </td>
                    </tr>
                  ) : filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="alb-message">
                        No employee records found.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((item) => {
                      const employee = item.employee || {};

                      const casual = getBalance(
                        item,
                        "Casual Leave"
                      );

                      const sick = getBalance(
                        item,
                        "Sick Leave"
                      );

                      const annual = getBalance(
                        item,
                        "Annual Leave"
                      );

                      return (
                        <tr key={employee._id}>

                          <td>
                            <div className="alb-employee">

                              <div className="alb-employee-avatar">
                                {(employee.name || "E")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <strong>
                                  {employee.name || "Unknown"}
                                </strong>

                                <small>
                                  {employee.employeeId || "—"}
                                </small>

                                <small>
                                  {employee.department || "—"}
                                </small>
                              </div>

                            </div>
                          </td>

                          <td>
                            <div className="alb-balance">
                              <strong>
                                {casual.available} days
                              </strong>

                              <small>
                                {casual.used} used /{" "}
                                {casual.totalAllowance} total
                              </small>
                            </div>
                          </td>

                          <td>
                            <div className="alb-balance">
                              <strong>
                                {sick.available} days
                              </strong>

                              <small>
                                {sick.used} used /{" "}
                                {sick.totalAllowance} total
                              </small>
                            </div>
                          </td>

                          <td>
                            <div className="alb-balance">
                              <strong>
                                {annual.available} days
                              </strong>

                              <small>
                                {annual.used} used /{" "}
                                {annual.totalAllowance} total
                              </small>
                            </div>
                          </td>

                          <td>
                            <button
                              className="alb-edit-btn"
                              disabled={saving}
                              onClick={() =>
                                handleEditAllowance(item)
                              }
                            >
                              Edit Allowance
                            </button>
                          </td>

                        </tr>
                      );
                    })
                  )}

                </tbody>

              </table>

            </div>

            <footer className="alb-table-footer">
              TechFlow ERP · Leave Balance Management
            </footer>

          </section>

        </div>
      </main>
    </div>
  );
}

export default AdminLeaveBalance;