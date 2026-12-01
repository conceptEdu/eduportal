
import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const ManageSchoolAdminStatus = ({ onBack }) => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.get(
        `${API_URL}/super-admin/school-admins?page=1&limit=100`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setAdmins(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "School Admins की सूची लोड नहीं हो सकी।"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleStatusChange = async (admin) => {
    const newStatus = !admin.isActive;

    const confirmed = window.confirm(
      `${admin.name} को ${newStatus ? "Active" : "Inactive"} करना चाहते हैं?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(admin._id);
      setError("");
      setMessage("");

      const token = sessionStorage.getItem("superadmin_token");

      await axios.patch(
        `${API_URL}/super-admin/school-admins/${admin._id}/status`,
        { isActive: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        `${admin.name} का Status सफलतापूर्वक ${newStatus ? "Active" : "Inactive"} किया गया।`
      );

      await fetchAdmins();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Status अपडेट नहीं हो सका।"
      );
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Activate / Deactivate School Admin</h2>

      {loading && <p style={styles.info}>Loading...</p>}

      {error && <p style={styles.error}>{error}</p>}
      {message && <p style={styles.success}>{message}</p>}

      {!loading && admins.length === 0 && !error && (
        <p style={styles.info}>कोई School Admin उपलब्ध नहीं है।</p>
      )}

      {!loading && admins.map((admin) => (
        <div key={admin._id} style={styles.adminBox}>
          <p><strong>Name:</strong> {admin.name}</p>
          <p><strong>Email:</strong> {admin.email}</p>
          <p>
            <strong>School:</strong>{" "}
            {admin.schoolId?.name || "N/A"}
          </p>
          <p>
            <strong>Status:</strong>{" "}
            <span style={{
              color: admin.isActive ? "green" : "red",
              fontWeight: "bold"
            }}>
              {admin.isActive ? "Active" : "Inactive"}
            </span>
          </p>

          <button
            type="button"
            style={{
              ...styles.statusButton,
              background: admin.isActive ? "#dc2626" : "#16a34a"
            }}
            disabled={updatingId === admin._id}
            onClick={() => handleStatusChange(admin)}
          >
            {updatingId === admin._id
              ? "Updating..."
              : admin.isActive
                ? "Deactivate Admin"
                : "Activate Admin"}
          </button>
        </div>
      ))}

      <button
        type="button"
        style={styles.homeButton}
        onClick={() => onBack && onBack()}
      >
        Home
      </button>
    </div>
  );
};

const styles = {
  container: {
    width: "100%",
    maxWidth: "550px",
    margin: "20px auto",
    padding: "16px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif"
  },
  heading: {
    textAlign: "center",
    fontSize: "21px",
    marginBottom: "20px"
  },
  adminBox: {
    border: "1px solid #ddd",
    borderRadius: "8px",
    padding: "14px",
    marginBottom: "14px",
    overflowWrap: "anywhere"
  },
  statusButton: {
    width: "100%",
    padding: "12px",
    marginTop: "8px",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontSize: "15px",
    cursor: "pointer"
  },
  homeButton: {
    width: "100%",
    padding: "12px",
    marginTop: "12px",
    background: "#fff",
    border: "1px solid #777",
    borderRadius: "6px",
    cursor: "pointer"
  },
  info: {
    textAlign: "center",
    padding: "12px"
  },
  error: {
    color: "red",
    textAlign: "center"
  },
  success: {
    color: "green",
    textAlign: "center"
  }
};

export default ManageSchoolAdminStatus;
