
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import Sidebar from "../components/Sidebar";
import "./EmployeeProfile.css";

const API_URL = "http://localhost:5000/api/employees/my-profile";

function EmployeeProfile() {
  const navigate = useNavigate();

  const [employee, setEmployee] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  // Edit profile states
  const [isEditing, setIsEditing] = useState(false);
  const [editPhone, setEditPhone] = useState("");
  const [editSkills, setEditSkills] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Fetch employee profile
  const fetchEmployeeProfile = async () => {
    try {
      const token = getToken();

      if (!token) {
        navigate("/employee/login", { replace: true });
        return;
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load employee profile"
        );
      }

      setEmployee(data.employee || {});
      setError("");
    } catch (err) {
      console.error("Profile fetch error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeProfile();
  }, []);

  const name = employee.name || "Employee";
  const email = employee.email || "Not available";
  const role = employee.role || "Employee";
  const employeeId = employee.employeeId || "Not available";
  const department = employee.department || "Not assigned";
  const designation = employee.designation || "Not assigned";
  const phone = employee.phone || "Not available";
  const status = employee.status || "Active";
  const photo = employee.photo || "";

  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Open edit form
  const handleEditProfile = () => {
    setEditPhone(employee.phone || "");
    setEditSkills(
      Array.isArray(employee.skills)
        ? employee.skills.join(", ")
        : ""
    );
    setSelectedPhoto(null);
    setPhotoPreview(employee.photo || "");
    setIsEditing(true);
  };

  // Select profile photo
  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({
        icon: "error",
        title: "Invalid File",
        text: "Please select an image file.",
      });
      event.target.value = "";
      return;
    }

    setSelectedPhoto(file);

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
  };

  // Save profile changes
  const handleSaveProfile = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);

      const token = getToken();

      if (!token) {
        navigate("/employee/login", { replace: true });
        return;
      }

      const formData = new FormData();

      formData.append("phone", editPhone);
      formData.append("skills", editSkills);

      if (selectedPhoto) {
        formData.append("photo", selectedPhoto);
      }

      const response = await fetch(API_URL, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update profile"
        );
      }

      setEmployee(data.employee || employee);
      setImageError(false);
      setIsEditing(false);
      setSelectedPhoto(null);

      if (photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }

      setPhotoPreview("");

      await Swal.fire({
        icon: "success",
        title: "Profile Updated!",
        text: "Your profile has been updated successfully.",
        confirmButtonColor: "#286b43",
      });
    } catch (err) {
      console.error("Profile update error:", err);

      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err.message || "Something went wrong.",
        confirmButtonColor: "#286b43",
      });
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancelEdit = () => {
    if (photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }

    setIsEditing(false);
    setSelectedPhoto(null);
    setPhotoPreview("");
  };

  // Logout
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/employee/login", { replace: true });
  }

  return (
    <div className="employee-profile-page">
      <Sidebar
        role="employee"
        activeMenu="My Profile"
        onLogout={handleLogout}
      />

      <main className="employee-profile-content">
        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">
              EMPLOYEE WORKSPACE
            </span>
            <h1>My Profile</h1>
            <p>
              Manage your personal information and professional identity.
            </p>
          </div>

          <div className="profile-heading-badge">
            <span className="online-dot"></span>
            Account Active
          </div>
        </div>

        {loading ? (
          <div className="profile-detail-card">
            Loading your profile...
          </div>
        ) : error ? (
          <div className="profile-detail-card">
            <p>{error}</p>
            <button onClick={fetchEmployeeProfile}>
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* PROFILE HERO */}
            <section className="profile-hero">
              <div className="profile-avatar">
                {photo && !imageError ? (
                  <img
                    src={photo}
                    alt={`${name}'s profile`}
                    onError={() => setImageError(true)}
                  />
                ) : (
                  initials || "E"
                )}
              </div>

              <div className="profile-hero-info">
                <span className="profile-welcome">
                  WELCOME BACK
                </span>
                <h2>{name}</h2>
                <p>{designation}</p>

                <div className="profile-tags">
                  <span>{role}</span>
                  <span>{employeeId}</span>
                </div>
              </div>

              <div className="profile-hero-status">
                <span className="status-label">
                  EMPLOYMENT STATUS
                </span>
                <strong>
                  <span className="online-dot"></span>
                  {status}
                </strong>
              </div>

              <button
                type="button"
                className="profile-edit-button"
                onClick={handleEditProfile}
              >
                ✎ Edit Profile
              </button>
            </section>

            {/* EDIT PROFILE FORM */}
            {isEditing && (
              <form
                className="profile-edit-form"
                onSubmit={handleSaveProfile}
              >
                <h3>Edit Your Profile</h3>

                <div className="profile-edit-field">
                  <label htmlFor="edit-phone">
                    Phone Number
                  </label>

                  <input
                    id="edit-phone"
                    type="tel"
                    value={editPhone}
                    onChange={(e) =>
                      setEditPhone(e.target.value)
                    }
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="profile-edit-field">
                  <label htmlFor="edit-skills">
                    Skills
                  </label>

                  <input
                    id="edit-skills"
                    type="text"
                    value={editSkills}
                    onChange={(e) =>
                      setEditSkills(e.target.value)
                    }
                    placeholder="Example: React, JavaScript, Node.js"
                  />

                  <small>
                    Separate each skill with a comma.
                  </small>
                </div>

                <div className="profile-edit-field">
                  <label htmlFor="edit-photo">
                    Profile Photo
                  </label>

                  <input
                    id="edit-photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                  />

                  {photoPreview && (
                    <div className="profile-photo-preview">
                      <img
                        src={photoPreview}
                        alt="Profile preview"
                      />
                      <span>Photo preview</span>
                    </div>
                  )}
                </div>

                <div className="profile-edit-actions">
                  <button
                    type="submit"
                    className="profile-save-button"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* QUICK INFORMATION */}
            <section className="profile-summary-grid">
              <div className="profile-summary-card">
                <span className="summary-icon">✉</span>
                <div>
                  <small>Email Address</small>
                  <strong>{email}</strong>
                </div>
              </div>

              <div className="profile-summary-card">
                <span className="summary-icon">▦</span>
                <div>
                  <small>Department</small>
                  <strong>{department}</strong>
                </div>
              </div>

              <div className="profile-summary-card">
                <span className="summary-icon">♙</span>
                <div>
                  <small>Employee ID</small>
                  <strong>{employeeId}</strong>
                </div>
              </div>
            </section>

            {/* INFORMATION SECTIONS */}
            <div className="profile-details-grid">
              <section className="profile-detail-card">
                <div className="detail-card-heading">
                  <div>
                    <span className="detail-eyebrow">
                      YOUR DETAILS
                    </span>
                    <h3>Personal Information</h3>
                  </div>
                  <span className="detail-heading-icon">♙</span>
                </div>

                <div className="detail-row">
                  <span>Full Name</span>
                  <strong>{name}</strong>
                </div>

                <div className="detail-row">
                  <span>Email Address</span>
                  <strong>{email}</strong>
                </div>

                <div className="detail-row">
                  <span>Phone Number</span>
                  <strong>{phone}</strong>
                </div>
              </section>

              <section className="profile-detail-card">
                <div className="detail-card-heading">
                  <div>
                    <span className="detail-eyebrow">
                      WORKSPACE
                    </span>
                    <h3>Professional Information</h3>
                  </div>
                  <span className="detail-heading-icon">▦</span>
                </div>

                <div className="detail-row">
                  <span>Employee ID</span>
                  <strong>{employeeId}</strong>
                </div>

                <div className="detail-row">
                  <span>Department</span>
                  <strong>{department}</strong>
                </div>

                <div className="detail-row">
                  <span>Designation</span>
                  <strong>{designation}</strong>
                </div>

                <div className="detail-row">
                  <span>Role</span>
                  <strong>{role}</strong>
                </div>

                <div className="detail-row">
                  <span>Employment Type</span>
                  <strong>
                    {employee.employmentType || "Not available"}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Reporting Manager</span>
                  <strong>
                    {employee.reportingManager || "Not assigned"}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Joining Date</span>
                  <strong>
                    {employee.joiningDate
                      ? new Date(
                          employee.joiningDate
                        ).toLocaleDateString()
                      : "Not available"}
                  </strong>
                </div>
              </section>
            </div>

            {/* SKILLS */}
            {employee.skills?.length > 0 && (
              <section className="profile-detail-card">
                <div className="detail-card-heading">
                  <div>
                    <span className="detail-eyebrow">
                      YOUR EXPERTISE
                    </span>
                    <h3>Skills</h3>
                  </div>
                  <span className="detail-heading-icon">✦</span>
                </div>

                <div className="profile-tags">
                  {employee.skills.map((skill, index) => (
                    <span key={index}>{skill}</span>
                  ))}
                </div>
              </section>
            )}

            <div className="profile-footer">
              <span>✦</span>
              Your workspace, your progress, your journey.
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default EmployeeProfile;
