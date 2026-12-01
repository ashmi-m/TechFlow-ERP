import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import ProjectManagerDashboard from "./pages/ProjectManagerDashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

import EmployeeManagement from "./pages/EmployeeManagement";
import AddEmployee from "./pages/AddEmployee";
import ViewEmployee from "./pages/ViewEmployee";
import DepartmentManagement from "./pages/DepartmentManagement";

import Projectmanagerlogin from "./pages/Projectmanagerlogin";
import MyProjects from "./pages/MyProjects";
import CreateProject from "./pages/CreateProject";
import CreateTask from "./pages/CreateTask";
import TaskManagement from "./pages/TaskManagement";
import EmployeeMyProjects from "./pages/EmployeeMyProjects";
import EmployeeMyTasks from "./pages/EmployeeMyTasks";
 import EmployeeLogin from "./pages/EmployeeLogin";
 import TeamMembers from "./pages/TeamMembers";
 import EditEmployee from "./pages/EditEmployee";
 import EmployeeAttendance from "./pages/EmployeeAttendance";
 import AdminAttendance from "./pages/AdminAttendance";
import AdminMonthlyReport from "./pages/AdminMonthlyReport";
import AdminProjects from "./pages/AdminProjects";
import AdminProjectDetails from "./pages/AdminProjectDetails";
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

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/employees" element={<EmployeeManagement />} />
          <Route path="/employees/add" element={<AddEmployee />} />
          <Route path="/employees/:id" element={<ViewEmployee />} />
          <Route path="/departments" element={<DepartmentManagement />} />
            <Route path="/attendance" element={<AdminAttendance />} />
      <Route path="/projects" element={<AdminProjects />} />
            <Route
  path="/attendance/monthly-report"
  element={<AdminMonthlyReport />}
/>
        </Route>

        {/* Project Manager Routes */}
<Route element={<ProtectedRoute allowedRoles={["project_manager"]} />}>

<Route
  path="/project-manager/team"
  element={<TeamMembers />}
/>

  <Route
    path="/project-manager/dashboard"
    element={<ProjectManagerDashboard />}
  />

  <Route
    path="/project-manager/projects"
    element={<MyProjects />}
  />

  <Route
    path="/project-manager/create-project"
    element={<CreateProject />}
  />
  

  {/* Task Management */}
  <Route
    path="/project-manager/tasks"
    element={<TaskManagement />}
  />

  {/* Create Task */}
  <Route
    path="/project-manager/tasks/create"
    element={<CreateTask />}
  />
  <Route
  path="/projects/:id"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminProjectDetails />
    </ProtectedRoute>
  }
/>
</Route>
{/* Employee Routes */}
<Route element={<ProtectedRoute allowedRoles={["employee"]} />}>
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
</Route>

<Route
  path="/employee/attendance"
  element={<EmployeeAttendance />}
/>


        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/employees/:id/edit" element={<EditEmployee />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;