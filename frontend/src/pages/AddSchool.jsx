
import { useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function AddSchool({ onBack, onSuccess }) {
  const [form, setForm] = useState({
    name: "",
    slug: "",
    domain: "",
    plan: "free"
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNameChange = (e) => {
    const name = e.target.value;

    setForm((prev) => ({
      ...prev,
      name,
      slug: name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setLoading(true);

      const token = sessionStorage.getItem("superadmin_token");

      const response = await axios.post(
        `${API_URL}/super-admin/schools`,
        {
          ...form,
          name: form.name.trim(),
          slug: form.slug.trim().toLowerCase(),
          domain: form.domain.trim().toLowerCase()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message || "School created successfully."
      );

      setForm({
        name: "",
        slug: "",
        domain: "",
        plan: "free"
      });

      if (onSuccess) onSuccess(response.data.data);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create school. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.container}>
      <section style={styles.formBox}>
        <h1 style={styles.heading}>Add New School</h1>
        <p style={styles.subtitle}>
          Register a school in EduPortal
        </p>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>School Name</label>
          <input
            name="name"
            value={form.name}
            onChange={handleNameChange}
            placeholder="Enter school name"
            style={styles.input}
            required
            maxLength={150}
          />

          <label style={styles.label}>School Slug</label>
          <input
            name="slug"
            value={form.slug}
            onChange={handleChange}
            placeholder="school-name"
            style={styles.input}
            required
          />

          <label style={styles.label}>School Domain</label>
          <input
            name="domain"
            value={form.domain}
            onChange={handleChange}
            placeholder="school.portalssp.in"
            style={styles.input}
            required
          />

          <label style={styles.label}>School Plan</label>
          <select
            name="plan"
            value={form.plan}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="free">Free</option>
            <option value="basic">Basic</option>
            <option value="premium">Premium</option>
          </select>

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
            type="submit"
            disabled={loading}
            style={styles.submitButton}
          >
            {loading ? "Adding School..." : "Add School"}
          </button>
        </form>

        <button
          type="button"
          onClick={onBack}
          style={styles.backButton}
        >
          ← Back
        </button>
      </section>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    padding: "18px",
    background: "#f1f5f9",
    boxSizing: "border-box"
  },
  formBox: {
    width: "100%",
    maxWidth: "450px",
    margin: "20px auto",
    padding: "22px",
    background: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 3px 14px rgba(0,0,0,0.06)",
    boxSizing: "border-box"
  },
  heading: {
    fontSize: "23px",
    color: "#1e293b",
    margin: "0 0 8px"
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "24px"
  },
  label: {
    display: "block",
    marginBottom: "7px",
    fontWeight: "600",
    color: "#334155"
  },
  input: {
    width: "100%",
    minHeight: "48px",
    padding: "10px",
    marginBottom: "18px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "16px",
    boxSizing: "border-box",
    background: "#ffffff"
  },
  submitButton: {
    width: "100%",
    minHeight: "48px",
    border: "none",
    borderRadius: "8px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer"
  },
  backButton: {
    width: "100%",
    minHeight: "44px",
    marginTop: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    cursor: "pointer"
  },
  error: {
    color: "#b91c1c",
    background: "#fee2e2",
    padding: "10px",
    borderRadius: "8px"
  },
  success: {
    color: "#166534",
    background: "#dcfce7",
    padding: "10px",
    borderRadius: "8px"
  }
};

export default AddSchool;
