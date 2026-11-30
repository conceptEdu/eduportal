
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function ViewSchools({ onBack, mode = "view" }) {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [schoolName, setSchoolName] = useState("");
  const [plan, setPlan] = useState("free");
  const [saving, setSaving] = useState(false);

  const pageSize = 5;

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

  useEffect(() => {
    fetchSchools();
  }, []);

  const startUpdate = (school) => {
    setSelectedSchool(school);
    setSchoolName(school.name);
    setPlan(school.plan || "free");
    setMessage("");
    setError("");
  };

  const cancelUpdate = () => {
    setSelectedSchool(null);
    setSchoolName("");
    setPlan("free");
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!selectedSchool) return;

    if (schoolName.trim().length < 2) {
      setError("School name कम से कम 2 characters का होना चाहिए।");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.put(
        `${API_URL}/super-admin/schools/${selectedSchool._id}`,
        {
          name: schoolName.trim(),
          plan
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message || "School updated successfully."
      );

      setSelectedSchool(null);
      await fetchSchools();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update school."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (school) => {
    const confirmed = window.confirm(
      `क्या आप "${school.name}" को Deactivate करना चाहते हैं? स्कूल का डेटा सुरक्षित रहेगा।`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.delete(
        `${API_URL}/super-admin/schools/${school._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message || "School deactivated successfully."
      );

      await fetchSchools();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to deactivate school."
      );
    } finally {
      setSaving(false);
    }
  };

  // NEW: Activate inactive school
  const handleActivate = async (school) => {
    const confirmed = window.confirm(
      `क्या आप "${school.name}" को फिर से Activate करना चाहते हैं?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.patch(
        `${API_URL}/super-admin/schools/${school._id}/activate`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message || "School activated successfully."
      );

      await fetchSchools();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to activate school."
      );
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(
    1,
    Math.ceil(schools.length / pageSize)
  );

  const startIndex = (page - 1) * pageSize;

  const visibleSchools = schools.slice(
    startIndex,
    startIndex + pageSize
  );

  const heading =
    mode === "update"
      ? "Update School"
      : mode === "delete"
      ? "Activate / Deactivate School"
      : "Registered Schools";

  return (
    <main style={styles.container}>
      <section style={styles.content}>
        <h1 style={styles.heading}>{heading}</h1>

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

        {message && (
          <p style={styles.success} role="status">
            {message}
          </p>
        )}

        {!loading && schools.length === 0 && !error && (
          <p style={styles.info}>
            No schools registered yet.
          </p>
        )}

        {!loading && visibleSchools.map((school) => (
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

            {mode === "update" && school.isActive && (
              <button
                type="button"
                style={styles.updateButton}
                disabled={saving}
                onClick={() => startUpdate(school)}
              >
                ✏️ Update This School
              </button>
            )}

            {mode === "delete" && school.isActive && (
              <button
                type="button"
                style={styles.deleteButton}
                disabled={saving}
                onClick={() => handleDeactivate(school)}
              >
                Deactivate School
              </button>
            )}

            {/* NEW: Activate button for inactive schools */}
            {mode === "delete" && !school.isActive && (
              <button
                type="button"
                style={styles.activateButton}
                disabled={saving}
                onClick={() => handleActivate(school)}
              >
                Activate School
              </button>
            )}
          </article>
        ))}

        {selectedSchool && mode === "update" && (
          <form onSubmit={handleUpdate} style={styles.form}>
            <h2 style={styles.formHeading}>
              Edit School Details
            </h2>

            <label style={styles.label}>
              School Name
            </label>

            <input
              style={styles.input}
              value={schoolName}
              onChange={(event) => setSchoolName(event.target.value)}
              required
              minLength={2}
            />

            <label style={styles.label}>
              Subscription Plan
            </label>

            <select
              style={styles.input}
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
            >
              <option value="free">Free</option>
              <option value="basic">Basic</option>
              <option value="premium">Premium</option>
            </select>

            <button
              type="submit"
              style={styles.updateButton}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              style={styles.backButton}
              onClick={cancelUpdate}
              disabled={saving}
            >
              Cancel
            </button>
          </form>
        )}

        {!loading && schools.length > 0 && (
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
  form: {
    padding: "16px",
    marginTop: "18px",
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: "10px"
  },
  formHeading: {
    fontSize: "18px",
    color: "#1e293b"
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
  updateButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  deleteButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#dc2626",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  // NEW: Activate button styling
  activateButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#15803d",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer"
  },
  backButton: {
    width: "100%",
    minHeight: "46px",
    marginTop: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#1e293b",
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
  },
  success: {
    padding: "12px",
    background: "#dcfce7",
    borderRadius: "8px",
    color: "#166534"
  }
};

export default ViewSchools;
