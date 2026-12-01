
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

  const fetchAdmins = async (currentPage) => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("superadmin_token");

      if (!token) {
        setError("Super Admin session समाप्त हो गया है। दोबारा Login करें।");
        return;
      }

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
        totalPages: Math.max(
          1,
          response.data.pagination?.totalPages || 1
        )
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

  const handleBack = () => {
    if (onBack) {
      onBack();
    }
  };

  const handlePrevious = () => {
    if (page > 1 && !loading) {
      setPage((previous) => previous - 1);
    }
  };

  const handleNext = () => {
    if (page < pagination.totalPages && !loading) {
      setPage((previous) => previous + 1);
    }
  };

  return (
    <div style={styles.container}>

      <div style={styles.header}>
        <h2 style={styles.heading}>View School Admins</h2>

        <button
          type="button"
          style={styles.backButton}
          onClick={handleBack}
        >
          ← Back
        </button>
      </div>

      <div style={styles.summary}>
        Total School Admins: <strong>{pagination.total}</strong>
      </div>

      {loading && (
        <p style={styles.info}>Loading School Admins...</p>
      )}

      {error && (
        <p style={styles.error}>{error}</p>
      )}

      {!loading && !error && admins.length === 0 && (
        <p style={styles.info}>
          कोई School Admin उपलब्ध नहीं है।
        </p>
      )}

      {!loading && admins.map((admin) => (
        <div key={admin._id} style={styles.adminBox}>

          <p>
            <strong>Name:</strong> {admin.name}
          </p>

          <p>
            <strong>Email:</strong> {admin.email}
          </p>

          <p>
            <strong>School:</strong>{" "}
            {admin.schoolId?.name || "N/A"}
          </p>

          <p>
            <strong>Domain:</strong>{" "}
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
          type="button"
          style={{
            ...styles.pageButton,
            opacity: page <= 1 || loading ? 0.5 : 1
          }}
          disabled={page <= 1 || loading}
          onClick={handlePrevious}
        >
          Previous
        </button>

        <span style={styles.pageText}>
          Page {page} of {pagination.totalPages}
        </span>

        <button
          type="button"
          style={{
            ...styles.pageButton,
            opacity:
              page >= pagination.totalPages || loading ? 0.5 : 1
          }}
          disabled={page >= pagination.totalPages || loading}
          onClick={handleNext}
        >
          Next
        </button>

      </div>

      <button
        type="button"
        style={styles.refreshButton}
        disabled={loading}
        onClick={() => fetchAdmins(page)}
      >
        Refresh
      </button>

      <button
        type="button"
        style={styles.homeButton}
        onClick={handleBack}
      >
        Home
      </button>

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

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap"
  },

  heading: {
    fontSize: "22px",
    margin: "10px 0"
  },

  backButton: {
    padding: "10px 16px",
    background: "#ffffff",
    border: "1px solid #777",
    borderRadius: "6px",
    cursor: "pointer"
  },

  summary: {
    padding: "14px",
    background: "#f1f5f9",
    borderRadius: "6px",
    marginTop: "16px",
    marginBottom: "16px"
  },

  adminBox: {
    border: "1px solid #ddd",
    borderRadius: "8px",
    padding: "14px",
    marginBottom: "12px",
    background: "#ffffff",
    overflowWrap: "anywhere"
  },

  info: {
    textAlign: "center",
    padding: "18px"
  },

  error: {
    color: "red",
    textAlign: "center",
    padding: "10px"
  },

  pagination: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    marginTop: "20px"
  },

  pageButton: {
    padding: "12px 14px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  pageText: {
    fontSize: "14px"
  },

  refreshButton: {
    width: "100%",
    padding: "12px",
    marginTop: "18px",
    background: "#ffffff",
    border: "1px solid #777",
    borderRadius: "6px",
    cursor: "pointer"
  },

  homeButton: {
    width: "100%",
    padding: "12px",
    marginTop: "10px",
    background: "#ffffff",
    border: "1px solid #777",
    borderRadius: "6px",
    cursor: "pointer"
  }
};

export default ViewSchoolAdmins;
