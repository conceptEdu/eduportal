
import { useEffect, useState } from "react";
import api from "../services/api";

function UpdateTeacher({ onBack, onHome }) {
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const handleSelectTeacher = (teacher) => {
    setSelectedTeacher(teacher);
    setName(teacher.name || "");
    setEmail(teacher.email || "");
    setPassword("");
    setError("");
    setMessage("");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!selectedTeacher) {
      setError("पहले Teacher चुनें।");
      return;
    }

    if (name.trim().length < 2) {
      setError("Name कम-से-कम 2 अक्षर का होना चाहिए।");
      return;
    }

    if (password && password.length < 12) {
      setError("नया Password कम-से-कम 12 अक्षर का होना चाहिए।");
      return;
    }

    const updateData = {
      name: name.trim(),
      email: email.trim().toLowerCase()
    };

    if (password) {
      updateData.password = password;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put(
        `/auth/teachers/${selectedTeacher._id || selectedTeacher.id}`,
        updateData
      );

      setMessage(
        response.data.message || "Teacher updated successfully."
      );

      setPassword("");
      await fetchTeachers();

      setSelectedTeacher((current) => {
        if (!current) return null;

        return {
          ...current,
          name: name.trim(),
          email: email.trim().toLowerCase()
        };
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Teacher update नहीं हो पाया।"
      );
    } finally {
      setSaving(false);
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
      padding: "12px",
      marginBottom: "8px",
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
    },
    label: {
      display: "block",
      marginTop: "14px",
      marginBottom: "6px",
      fontWeight: "600"
    },
    input: {
      width: "100%",
      padding: "12px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      boxSizing: "border-box",
      fontSize: "16px"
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

      <h2 style={styles.heading}>Update Teacher</h2>

      <h3>Select Teacher</h3>

      <p>Total Teachers: {pagination.total}</p>

      {loading && <p>Loading Teachers...</p>}

      {error && (
        <p style={{ color: "#dc2626" }}>{error}</p>
      )}

      {!loading && teachers.map((teacher) => (
        <button
          key={teacher._id || teacher.id}
          type="button"
          style={{
            ...styles.teacher,
            ...(selectedTeacher?._id === teacher._id ||
            selectedTeacher?.id === teacher.id
              ? styles.selected
              : {})
          }}
          onClick={() => handleSelectTeacher(teacher)}
        >
          <strong>{teacher.name}</strong>
          <br />
          <small>{teacher.email}</small>
        </button>
      ))}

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
        <form onSubmit={handleUpdate}>
          <hr />

          <h3>Update Details</h3>

          <label style={styles.label}>Teacher Name</label>
          <input
            style={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
          />

          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label style={styles.label}>
            New Password (Optional)
          </label>
          <input
            style={styles.input}
            type="password"
            placeholder="Minimum 12 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={12}
          />

          {error && (
            <p style={{ color: "#dc2626" }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "#15803d" }}>{message}</p>
          )}

          <button
            type="submit"
            style={{
              ...styles.button,
              background: "#12345a",
              color: "#ffffff",
              marginTop: "18px"
            }}
            disabled={saving}
          >
            {saving ? "Updating..." : "Update Teacher"}
          </button>
        </form>
      )}
    </main>
  );
}

export default UpdateTeacher;
