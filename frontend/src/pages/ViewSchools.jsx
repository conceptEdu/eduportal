
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function ViewSchools({ onBack }) {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 5;

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem("superadmin_token");

        const response = await axios.get(
          `${API_URL}/super-admin/schools`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setSchools(response.data.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load schools."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSchools();
  }, []);

  const totalPages = Math.max(
    1,
    Math.ceil(schools.length / pageSize)
  );

  const startIndex = (page - 1) * pageSize;

  const visibleSchools = schools.slice(
    startIndex,
    startIndex + pageSize
  );

  return (
    <main style={styles.container}>
      <section style={styles.content}>
        <h1 style={styles.heading}>Registered Schools</h1>

        <p style={styles.subtitle}>
          Total Schools: {schools.length}
        </p>

        {loading && (
          <p style={styles.info}>Loading schools...</p>
        )}

        {error && (
          <p style={styles.error} role="alert">
            {error}
          </p>
        )}

        {!loading && !error && schools.length === 0 && (
          <p style={styles.info}>
            No schools registered yet.
          </p>
        )}

        {!loading && !error && visibleSchools.map((school) => (
          <article key={school._id} style={styles.school}>
            <h2 style={styles.schoolName}>
              {school.name}
            </h2>

            <p style={styles.detail}>
              <strong>Slug:</strong> {school.slug}
            </p>

            <p style={styles.detail}>
              <strong>Domain:</strong>
              <br />
              {school.domain}
            </p>

            <p style={styles.detail}>
              <strong>Plan:</strong> {school.plan}
            </p>

            <span
              style={{
                ...styles.status,
                background: school.isActive ? "#dcfce7" : "#fee2e2",
                color: school.isActive ? "#166534" : "#991b1b"
              }}
            >
              {school.isActive ? "Active" : "Inactive"}
            </span>
          </article>
        ))}

        {!loading && !error && schools.length > 0 && (
          <div style={styles.pagination}>
            <button
              style={styles.pageButton}
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Previous
            </button>

            <span style={styles.pageText}>
              {page} / {totalPages}
            </span>

            <button
              style={styles.pageButton}
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onBack}
          style={styles.backButton}
        >
          ← Back to Dashboard
        </button>
      </section>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    padding: "16px",
    background: "#f1f5f9",
    boxSizing: "border-box"
  },
  content: {
    maxWidth: "500px",
    margin: "15px auto"
  },
  heading: {
    fontSize: "24px",
    color: "#1e293b",
    marginBottom: "6px"
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "20px"
  },
  school: {
    padding: "16px",
    marginBottom: "14px",
    borderRadius: "10px",
    background: "#ffffff",
    border: "1px solid #e2e8f0"
  },
  schoolName: {
    fontSize: "18px",
    color: "#1e293b",
    margin: "0 0 12px"
  },
  detail: {
    fontSize: "14px",
    color: "#475569",
    overflowWrap: "anywhere",
    margin: "8px 0"
  },
  status: {
    display: "inline-block",
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
    marginTop: "5px"
  },
  pagination: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    margin: "20px 0"
  },
  pageButton: {
    minHeight: "44px",
    padding: "0 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    cursor: "pointer"
  },
  pageText: {
    fontSize: "14px",
    color: "#334155"
  },
  backButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "12px",
    border: "none",
    borderRadius: "8px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  info: {
    padding: "16px",
    background: "#ffffff",
    borderRadius: "8px",
    color: "#475569"
  },
  error: {
    padding: "12px",
    background: "#fee2e2",
    borderRadius: "8px",
    color: "#991b1b"
  }
};

export default ViewSchools;
