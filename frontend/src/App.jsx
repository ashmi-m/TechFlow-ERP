
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCalendar from "./pages/AdminCalendar";
import ProjectManagerDashboard from "./pages/ProjectManagerDashboard";
import ProjectManagerSettings from "./pages/ProjectManagerSettings";
import EmployeeDashboard from "./pages/EmployeeDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

import EmployeeManagement from "./pages/EmployeeManagement";
import AddEmployee from "./pages/AddEmployee";
import ViewEmployee from "./pages/ViewEmployee";
import EditEmployee from "./pages/EditEmployee";
import DepartmentManagement from "./pages/DepartmentManagement";

import Projectmanagerlogin from "./pages/Projectmanagerlogin";
import MyProjects from "./pages/MyProjects";
import CreateProject from "./pages/CreateProject";
import CreateTask from "./pages/CreateTask";
import TaskManagement from "./pages/TaskManagement";
import TeamMembers from "./pages/TeamMembers";

import EmployeeLogin from "./pages/EmployeeLogin";
import EmployeeMyProjects from "./pages/EmployeeMyProjects";
import EmployeeMyTasks from "./pages/EmployeeMyTasks";
import EmployeeAttendance from "./pages/EmployeeAttendance";
import EmployeeMyLeave from "./pages/EmployeeMyLeave";
import AdminAttendance from "./pages/AdminAttendance";
import AdminLeaveManagement from "./pages/AdminLeaveManagement";
import AdminLeaveBalance from "./pages/AdminLeaveBalance";
import AdminMonthlyReport from "./pages/AdminMonthlyReport";
import AdminProjects from "./pages/AdminProjects";
import AdminProjectDetails from "./pages/AdminProjectDetails";
import Projectmanagerreports from "./pages/Projectmanagerreports";
import ProjectManagerManagement from "./pages/ProjectManagerManagement";
import AdminReports from "./pages/AdminReports";
import EmployeeProfile from "./pages/EmployeeProfile";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Common Login */}
        <Route path="/" element={<Login />} />

        {/* Project Manager Login */}
        <Route
          path="/project-manager/login"
          element={<Projectmanagerlogin />}
        />

        {/* Employee Login */}
        <Route
          path="/employee/login"
          element={<EmployeeLogin />}
        />

        {/* ================= ADMIN ROUTES ================= */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route
  path="/calendar"
  element={<AdminCalendar />}
/>
          <Route
            path="/dashboard"
            element={<AdminDashboard />}
          />
          <Route
  path="/reports"
  element={<AdminReports />}
/>


          {/* Employee Management */}
          <Route
            path="/employees"
            element={<EmployeeManagement />}
          />

          <Route
            path="/employees/add"
            element={<AddEmployee />}
          />

          <Route
            path="/employees/:id"
            element={<ViewEmployee />}
          />

          <Route
            path="/employees/:id/edit"
            element={<EditEmployee />}
          />

          {/* Department Management */}
          <Route
            path="/departments"
            element={<DepartmentManagement />}
          />

          {/* Project Manager Management */}
<Route
  path="/project-managers"
  element={<ProjectManagerManagement />}
/>


          {/* Attendance */}
          <Route
            path="/attendance"
            element={<AdminAttendance />}
          />
          {/* Leave Management */}
<Route
  path="/leave-management"
  element={<AdminLeaveManagement />}
/>
<Route
  path="/leave-balance"
  element={<AdminLeaveBalance />}
/>

          <Route
            path="/attendance/monthly-report"
            element={<AdminMonthlyReport />}
          />

          {/* Project Management */}
          <Route
            path="/projects"
            element={<AdminProjects />}
          />
          <Route
  path="/projects/create"
  element={<CreateProject />}
/>


 

          <Route
            path="/projects/:id"
            element={<AdminProjectDetails />}
          />

        </Route>

        {/* ================= PROJECT MANAGER ROUTES ================= */}
        <Route
          element={<ProtectedRoute allowedRoles={["project_manager"]} />}
        >

          <Route
            path="/project-manager/dashboard"
            element={<ProjectManagerDashboard />}
          />

          <Route
            path="/project-manager/team"
            element={<TeamMembers />}
          />

          <Route
            path="/project-manager/projects"
            element={<MyProjects />}
          />

          <Route
            path="/project-manager/create-project"
            element={<CreateProject />}
          />

          <Route
            path="/project-manager/tasks"
            element={<TaskManagement />}
          />

          <Route
            path="/project-manager/tasks/create"
            element={<CreateTask />}
          />

          {/* Project Manager Reports */}
  <Route
    path="/project-manager/reports"
    element={<Projectmanagerreports />}
  />
  <Route
  path="/project-manager/settings"
  element={<ProjectManagerSettings />}
/>


        </Route>

        {/* ================= EMPLOYEE ROUTES ================= */}
        <Route
          element={<ProtectedRoute allowedRoles={["employee"]} />}
        >

          <Route
            path="/employee/dashboard"
            element={<EmployeeDashboard />}
          />

          <Route
            path="/employee/projects"
            element={<EmployeeMyProjects />}
          />

          <Route
            path="/employee/tasks"
            element={<EmployeeMyTasks />}
          />

          <Route
            path="/employee/attendance"
            element={<EmployeeAttendance />}
          />
<Route
  path="/employee/profile"
  element={<EmployeeProfile />}
/>
<Route
  path="/employee/leave"
  element={<EmployeeMyLeave />}
/>
        </Route>

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
