import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ allowedRoles, children }) {
  // Get token from localStorage or sessionStorage
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Get logged-in user
  const userData =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

  let user = null;

  try {
    user = userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error("Invalid user data in storage:", error);
  }

  // Check whether the user is logged in
  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  // Check whether the user's role is allowed
  if (!allowedRoles || !allowedRoles.includes(user.role)) {
    if (user.role === "project_manager") {
      return <Navigate to="/project-manager/login" replace />;
    }

    if (user.role === "employee") {
      return <Navigate to="/employee/login" replace />;
    }

    return <Navigate to="/" replace />;
  }

  // Render the child route or nested route
  return children ? children : <Outlet />;
}

export default ProtectedRoute;