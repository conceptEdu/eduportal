
import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const ViewSchoolAdmins = ({ onBack }) => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1
  });

  const limit = 5;

  const fetchAdmins = async (currentPage = page) => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.get(
        `${API_URL}/super-admin/school-admins`,
        {
          params: {
            page: currentPage,
            limit
          },
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setAdmins(response.data.data || []);

      setPagination({
        total: response.data.pagination?.total || 0,
        totalPages: response.data.pagination?.totalPages || 1
      });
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
    fetchAdmins(page);
  }, [page]);

  const handleRefresh = () => {
    fetchAdmins(page);
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>View School Admins</h2>

      <div style={styles.summary}>
        Total School Admins: <strong>{pagination.total}</strong>
      </div>

      {loading && <p style={styles.info}>Loading...</p>}

      {error && <p style={styles.error}>{error}</p>}

      {!loading && !error && admins.length === 0 && (
        <p style={styles.info}>कोई School Admin उपलब्ध नहीं है।</p>
      )}

      {!loading && admins.map((admin) => (
        <div key={admin._id} style={styles.adminBox}>
          <p><strong>Name:</strong> {admin.name}</p>
          <p><strong>Email:</strong> {admin.email}</p>
          <p>
            <strong>School:</strong>{" "}
            {admin.schoolId?.name || "School information unavailable"}
          </p>
          <p>
            <strong>School Domain:</strong>{" "}
            {admin.schoolId?.domain || "N/A"}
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
        </div>
      ))}

      <div style={styles.pagination}>
        <button
          style={styles.button}
          disabled={page <= 1 || loading}
          onClick={() => setPage((prev) => prev - 1)}
        >
          Back
        </button>

        <span style={styles.pageText}>
          Page {page} of {pagination.totalPages}
        </span>

        <button
          style={styles.button}
          disabled={page >= pagination.totalPages || loading}
          onClick={() => setPage((prev) => prev + 1)}
        >
          Next
        </button>
      </div>

      <div style={styles.footer}>
        <button style={styles.secondaryButton} onClick={handleRefresh}>
          Refresh
        </button>

        <button
          style={styles.secondaryButton}
          onClick={() => onBack && onBack()}
        >
          Home
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    width: "100%",
    maxWidth: "600px",
    margin: "20px auto",
    padding: "16px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif"
  },
  heading: {
    textAlign: "center",
    fontSize: "22px",
    marginBottom: "18px"
  },
  summary: {
    padding: "12px",
    background: "#f1f5f9",
    borderRadius: "6px",
    marginBottom: "15px"
  },
  adminBox: {
    border: "1px solid #ddd",
    borderRadius: "8px",
    padding: "12px",
    marginBottom: "12px",
    background: "#fff",
    overflowWrap: "anywhere"
  },
  info: {
    textAlign: "center",
    padding: "15px"
  },
  error: {
    color: "red",
    textAlign: "center"
  },
  pagination: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    marginTop: "20px"
  },
  pageText: {
    fontSize: "14px"
  },
  button: {
    padding: "10px 16px",
    border: "none",
    borderRadius: "5px",
    background: "#2563eb",
    color: "white",
    cursor: "pointer"
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    marginTop: "20px"
  },
  secondaryButton: {
    flex: 1,
    padding: "11px",
    border: "1px solid #777",
    borderRadius: "5px",
    background: "#fff",
    cursor: "pointer"
  }
};

export default ViewSchoolAdmins;
