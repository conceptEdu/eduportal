
import { useEffect, useState } from "react";
import api from "../services/api";

function DeleteTeacher({ onBack, onHome }) {
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  });
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTeachers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/auth/teachers?page=${page}&limit=10`
      );

      setTeachers(response.data.data || []);
      setPagination(response.data.pagination || {
        total: 0,
        totalPages: 0
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Teacher list प्राप्त नहीं हो सकी।"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [page]);

  const handleDelete = async () => {
    if (!selectedTeacher) return;

    const confirmed = window.confirm(
      `क्या आप ${selectedTeacher.name} को निष्क्रिय करना चाहते हैं?`
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setMessage("");

    try {
      const teacherId =
        selectedTeacher._id || selectedTeacher.id;

      const response = await api.delete(
        `/auth/teachers/${teacherId}`
      );

      setMessage(
        response.data.message || "Teacher deactivated successfully."
      );

      setSelectedTeacher(null);
      await fetchTeachers();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Teacher delete नहीं हो पाया।"
      );
    } finally {
      setDeleting(false);
    }
  };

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
      padding: "10px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "bold",
      cursor: "pointer"
    },
    teacher: {
      width: "100%",
      padding: "13px",
      marginBottom: "9px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      textAlign: "left",
      cursor: "pointer",
      boxSizing: "border-box"
    },
    selected: {
      border: "2px solid #2563eb",
      background: "#eff6ff"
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

      <h2 style={styles.heading}>Delete Teacher</h2>

      <p>Total Teachers: {pagination.total}</p>

      {loading && <p>Loading Teachers...</p>}

      {error && (
        <p style={{ color: "#dc2626" }}>{error}</p>
      )}

      {message && (
        <p style={{ color: "#15803d" }}>{message}</p>
      )}

      {!loading && teachers.length === 0 && (
        <p>No active teachers found.</p>
      )}

      {!loading && teachers.map((teacher) => {
        const isSelected =
          selectedTeacher &&
          (selectedTeacher._id || selectedTeacher.id) ===
          (teacher._id || teacher.id);

        return (
          <button
            key={teacher._id || teacher.id}
            type="button"
            style={{
              ...styles.teacher,
              ...(isSelected ? styles.selected : {})
            }}
            onClick={() => {
              setSelectedTeacher(teacher);
              setError("");
              setMessage("");
            }}
          >
            <strong>{teacher.name}</strong>
            <br />
            <small>{teacher.email}</small>
          </button>
        );
      })}

      {!loading && pagination.totalPages > 0 && (
        <div style={styles.navigation}>
          <button
            style={styles.button}
            disabled={page <= 1}
            onClick={() => {
              setSelectedTeacher(null);
              setPage((current) => current - 1);
            }}
          >
            Previous
          </button>

          <span style={{ alignSelf: "center" }}>
            {page}/{pagination.totalPages}
          </span>

          <button
            style={styles.button}
            disabled={page >= pagination.totalPages}
            onClick={() => {
              setSelectedTeacher(null);
              setPage((current) => current + 1);
            }}
          >
            Next
          </button>
        </div>
      )}

      {selectedTeacher && (
        <section
          style={{
            marginTop: "20px",
            padding: "15px",
            border: "1px solid #fecaca",
            borderRadius: "10px"
          }}
        >
          <h3>Selected Teacher</h3>

          <p>Name: {selectedTeacher.name}</p>
          <p>Email: {selectedTeacher.email}</p>

          <button
            style={{
              ...styles.button,
              background: "#dc2626",
              color: "#ffffff",
              border: "none"
            }}
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? "Deleting..." : "Confirm Delete"}
          </button>
        </section>
      )}
    </main>
  );
}

export default DeleteTeacher;
