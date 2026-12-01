
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function CreateSchoolAdmin({ onBack }) {
  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        const token = sessionStorage.getItem("superadmin_token");

        const response = await axios.get(
          `${API_URL}/super-admin/schools`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const schoolList = response.data.data || [];
        const activeSchools = schoolList.filter(
          (school) => school.isActive
        );

        setSchools(activeSchools);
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

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!schoolId) {
      setError("Please select a school.");
      return;
    }

    if (name.trim().length < 2) {
      setError("Name must have at least 2 characters.");
      return;
    }

    if (password.length < 12) {
      setError("Password कम से कम 12 characters का होना चाहिए।");
      return;
    }

    try {
      setSaving(true);

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.post(
        `${API_URL}/super-admin/school-admins`,
        {
          schoolId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message ||
        "School Admin created successfully."
      );

      setName("");
      setEmail("");
      setPassword("");
      setSchoolId("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create School Admin."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main style={styles.container}>
      <section style={styles.content}>
        <h1 style={styles.heading}>
          Create School Admin
        </h1>

        <p style={styles.subtitle}>
          Create an Admin account for a registered school.
        </p>

        {loading ? (
          <p style={styles.info}>Loading schools...</p>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            <label style={styles.label}>
              Select School
            </label>

            <select
              style={styles.input}
              value={schoolId}
              onChange={(event) => setSchoolId(event.target.value)}
              required
            >
              <option value="">-- Select School --</option>

              {schools.map((school) => (
                <option key={school._id} value={school._id}>
                  {school.name}
                </option>
              ))}
            </select>

            {schools.length === 0 && (
              <p style={styles.info}>
                No active schools available.
              </p>
            )}

            <label style={styles.label}>
              Admin Name
            </label>

            <input
              type="text"
              style={styles.input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter Admin Name"
              minLength={2}
              maxLength={100}
              required
            />

            <label style={styles.label}>
              Email Address
            </label>

            <input
              type="email"
              style={styles.input}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter Admin Email"
              required
            />

            <label style={styles.label}>
              Password
            </label>

            <input
              type="password"
              style={styles.input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimum 12 characters"
              minLength={12}
              required
            />

            <p style={styles.hint}>
              Password कम से कम 12 characters का होना चाहिए।
            </p>

            <button
              type="submit"
              style={styles.submitButton}
              disabled={saving || loading || schools.length === 0}
            >
              {saving ? "Creating..." : "Create School Admin"}
            </button>
          </form>
        )}

        {error && (
          <p style={styles.error} role="alert">
            {error}
          </p>
        )}

        {message && (
          <p style={styles.success} role="status">
            {message}
          </p>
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
    color: "#1e293b"
  },
  subtitle: {
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "20px"
  },
  form: {
    padding: "18px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "10px"
  },
  label: {
    display: "block",
    marginTop: "14px",
    marginBottom: "6px",
    color: "#334155",
    fontWeight: "600"
  },
  input: {
    width: "100%",
    minHeight: "46px",
    padding: "10px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "15px"
  },
  hint: {
    color: "#64748b",
    fontSize: "12px"
  },
  submitButton: {
    width: "100%",
    minHeight: "48px",
    marginTop: "18px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  backButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "14px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#1e293b",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  info: {
    padding: "12px",
    background: "#ffffff",
    borderRadius: "8px",
    color: "#475569"
  },
  error: {
    padding: "12px",
    background: "#fee2e2",
    borderRadius: "8px",
    color: "#991b1b"
  },
  success: {
    padding: "12px",
    background: "#dcfce7",
    borderRadius: "8px",
    color: "#166534"
  }
};

export default CreateSchoolAdmin;
