
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

function ManageGlobalSections({ onBack, onHome }) {
  const [sections, setSections] = useState([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = sessionStorage.getItem("superadmin_token");

  const api = axios.create({
    baseURL: API_URL,
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const resetForm = () => {
    setName("");
    setEditingId(null);
  };

  // Fetch Global Sections
  const fetchSections = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/super-admin/global-sections");
      setSections(response.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  // Create / Update Global Section
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const normalizedName = name.trim().toUpperCase();

    if (!/^[A-Z0-9]{1,10}$/.test(normalizedName)) {
      setError("केवल A-Z और 0-9 लिखें। अधिकतम 10 characters।");
      return;
    }

    setSubmitting(true);

    try {
      let response;

      if (editingId) {
        response = await api.put(
          `/super-admin/global-sections/${editingId}`,
          { name: normalizedName }
        );
      } else {
        response = await api.post(
          "/super-admin/global-sections",
          { name: normalizedName }
        );
      }

      setSuccess(
        response.data?.message || "Operation सफल हुआ।"
      );

      resetForm();
      await fetchSections();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Global Section
  const handleEdit = (item) => {
    setEditingId(item._id);
    setName(item.name);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Activate / Deactivate
  const handleStatus = async (item) => {
    const nextStatus = !item.isActive;

    const confirmed = window.confirm(
      `Section ${item.name} को ${
        nextStatus ? "Activate" : "Deactivate"
      } करना चाहते हैं?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/super-admin/global-sections/${item._id}/status`,
        { isActive: nextStatus }
      );

      setSuccess(
        response.data?.message || "Status Update सफल हुआ।"
      );

      await fetchSections();

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const styles = {
    container: {
      width: "100%",
      maxWidth: "520px",
      margin: "15px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#1e293b"
    },
    heading: {
      textAlign: "center",
      fontSize: "22px",
      color: "#12345a"
    },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "7px",
      fontSize: "14px"
    },
    input: {
      width: "100%",
      minHeight: "46px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "16px"
    },
    primary: {
      width: "100%",
      minHeight: "48px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: "15px",
      cursor: "pointer"
    },
    button: {
      width: "100%",
      minHeight: "44px",
      padding: "10px",
      marginTop: "9px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    item: {
      padding: "13px",
      marginTop: "11px",
      border: "1px solid #dbe3ed",
      borderRadius: "9px",
      background: "#ffffff"
    },
    message: {
      padding: "11px",
      margin: "12px 0",
      borderRadius: "8px",
      fontSize: "14px"
    }
  };

  return (
    <main style={styles.container}>
      <button
        type="button"
        style={styles.button}
        onClick={onBack}
      >
        ← Back
      </button>

      <h2 style={styles.heading}>
        Global Section Master
      </h2>

      <p style={{ textAlign: "center", color: "#64748b" }}>
        Shared Section Labels for All Schools
      </p>

      {error && (
        <div
          role="alert"
          style={{
            ...styles.message,
            background: "#fee2e2",
            color: "#991b1b"
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            ...styles.message,
            background: "#dcfce7",
            color: "#166534"
          }}
        >
          {success}
        </div>
      )}

      {/* Create / Update Form */}
      <section style={styles.item}>
        <h3>
          {editingId ? "Update Global Section" : "Add Global Section"}
        </h3>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>
            Section Name *
          </label>

          <input
            type="text"
            style={styles.input}
            value={name}
            onChange={(event) =>
              setName(event.target.value.toUpperCase())
            }
            placeholder="Example: A"
            maxLength={10}
            required
            disabled={submitting}
          />

          <p style={{ fontSize: "12px", color: "#64748b" }}>
            केवल A-Z और 0-9 स्वीकार होंगे।
          </p>

          <button
            type="submit"
            style={styles.primary}
            disabled={submitting}
          >
            {submitting
              ? "Please Wait..."
              : editingId
                ? "Update Global Section"
                : "Add Global Section"}
          </button>

          {editingId && (
            <button
              type="button"
              style={styles.button}
              onClick={resetForm}
              disabled={submitting}
            >
              Cancel Update
            </button>
          )}
        </form>
      </section>

      {/* Global Section List */}
      <section style={{ marginTop: "24px" }}>
        <h3>Global Sections</h3>

        <button
          type="button"
          style={styles.button}
          onClick={fetchSections}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh Sections"}
        </button>

        {!loading && (
          <p style={{ color: "#64748b", fontSize: "13px" }}>
            Total Sections: {sections.length}
          </p>
        )}

        {loading && <p>Loading Global Sections...</p>}

        {!loading && sections.length === 0 && (
          <p>No Global Sections found.</p>
        )}

        {!loading && sections.map((item) => (
          <article key={item._id} style={styles.item}>
            <strong>Section {item.name}</strong>

            <p style={{ fontSize: "14px" }}>
              Status: {item.isActive ? "Active" : "Inactive"}
            </p>

            <button
              type="button"
              style={styles.button}
              onClick={() => handleEdit(item)}
              disabled={!item.isActive || submitting}
            >
              Update Section
            </button>

            <button
              type="button"
              style={styles.button}
              onClick={() => handleStatus(item)}
              disabled={submitting}
            >
              {item.isActive ? "Deactivate" : "Activate"}
            </button>
          </article>
        ))}
      </section>

      <button
        type="button"
        style={{ ...styles.button, marginTop: "24px" }}
        onClick={onHome}
      >
        Home – Super Admin Dashboard
      </button>
    </main>
  );
}

export default ManageGlobalSections;
