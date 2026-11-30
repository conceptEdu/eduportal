
import { useEffect, useState } from "react";
import api from "../services/api";

function ViewTeachers({ onBack, onHome }) {
  const [teachers, setTeachers] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchTeachers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/auth/teachers?page=${page}&limit=10`
        );

        if (cancelled) return;

        setTeachers(response.data.data || []);
        setPagination(response.data.pagination || {
          total: 0,
          totalPages: 0
        });
      } catch (err) {
        if (cancelled) return;

        setError(
          err.response?.data?.message ||
          "Teacher list प्राप्त नहीं हो सकी।"
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchTeachers();

    return () => {
      cancelled = true;
    };
  }, [page]);

  const styles = {
    container: {
      maxWidth: "500px",
      width: "100%",
      margin: "20px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif"
    },
    heading: {
      textAlign: "center",
      color: "#12345a"
    },
    navigation: {
      display: "flex",
      gap: "10px",
      marginBottom: "20px"
    },
    button: {
      flex: 1,
      minHeight: "44px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "bold",
      cursor: "pointer"
    },
    teacher: {
      padding: "14px",
      marginBottom: "12px",
      border: "1px solid #dbe3ed",
      borderRadius: "10px",
      background: "#ffffff",
      overflowWrap: "anywhere"
    },
    name: {
      margin: "0 0 7px",
      color: "#12345a",
      fontSize: "17px"
    },
    email: {
      margin: 0,
      color: "#475569",
      fontSize: "14px"
    },
    pagination: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "10px",
      marginTop: "20px"
    }
  };

  return (
    <main style={styles.container}>
      <div style={styles.navigation}>
        <button style={styles.button} onClick={onBack}>
          ← Back
        </button>

        <button style={styles.button} onClick={onHome}>
          Home
        </button>
      </div>

      <h2 style={styles.heading}>View Teachers</h2>

      <p>
        Total Teachers: <strong>{pagination.total}</strong>
      </p>

      {loading && <p>Loading Teachers...</p>}

      {error && (
        <p style={{ color: "#dc2626" }}>{error}</p>
      )}

      {!loading && !error && teachers.length === 0 && (
        <p>No active teachers found.</p>
      )}

      {!loading && !error && teachers.map((teacher, index) => (
        <div key={teacher._id || teacher.id} style={styles.teacher}>
          <h3 style={styles.name}>
            {index + 1 + (page - 1) * 10}. {teacher.name}
          </h3>

          <p style={styles.email}>
            {teacher.email}
          </p>
        </div>
      ))}

      {!loading && pagination.totalPages > 0 && (
        <div style={styles.pagination}>
          <button
            style={styles.button}
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <span>
            {page} / {pagination.totalPages}
          </span>

          <button
            style={styles.button}
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}

export default ViewTeachers;
