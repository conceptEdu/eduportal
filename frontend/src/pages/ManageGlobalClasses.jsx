
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

function ManageGlobalClasses({ onBack, onHome }) {
  const [state, setState] = useState("Jharkhand");
  const [board, setBoard] = useState("JAC");

  const [classes, setClasses] = useState([]);
  const [classNumber, setClassNumber] = useState("");
  const [name, setName] = useState("");
  const [hasStreams, setHasStreams] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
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

  const styles = {
    container: {
      maxWidth: "520px",
      width: "100%",
      margin: "15px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#1e293b"
    },
    heading: {
      textAlign: "center",
      fontSize: "23px",
      color: "#12345a"
    },
    button: {
      width: "100%",
      minHeight: "46px",
      padding: "11px",
      marginTop: "9px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    input: {
      width: "100%",
      minHeight: "46px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "15px"
    },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "7px",
      fontSize: "14px"
    },
    field: {
      marginBottom: "16px"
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
    item: {
      padding: "13px",
      marginTop: "12px",
      border: "1px solid #dbe3ed",
      borderRadius: "9px",
      background: "#ffffff"
    },
    message: {
      padding: "11px",
      margin: "12px 0",
      borderRadius: "8px",
      fontSize: "14px"
    },
    checkboxRow: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "16px",
      fontSize: "14px"
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setClassNumber("");
    setName("");
    setHasStreams(false);
  };

  const fetchClasses = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/super-admin/global-classes", {
        params: { state, board }
      });

      setClasses(response.data?.data || []);
    } catch (err) {
      setClasses([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    resetForm();
    fetchClasses();
  }, [state, board]);

  const handleClassNumberChange = (value) => {
    setClassNumber(value);

    const number = Number(value);

    if (number === 11 || number === 12) {
      setName(`Class ${number}`);
      setHasStreams(true);
    } else {
      setName(value ? `Class ${number}` : "");
      setHasStreams(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!classNumber || !name.trim()) {
      setError("Class Number और Class Name अनिवार्य हैं।");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        state,
        board,
        classNumber: Number(classNumber),
        name: name.trim(),
        hasStreams
      };

      if (editingId) {
        const response = await api.put(
          `/super-admin/global-classes/${editingId}`,
          payload
        );

        setSuccess(
          response.data?.message || "Global Class Update हो गई।"
        );
      } else {
        const response = await api.post(
          "/super-admin/global-classes",
          payload
        );

        setSuccess(
          response.data?.message || "Global Class बनाई गई।"
        );
      }

      resetForm();
      await fetchClasses();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setClassNumber(String(item.classNumber));
    setName(item.name);
    setHasStreams(Boolean(item.hasStreams));

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleStatus = async (item) => {
    const nextStatus = !item.isActive;

    if (!window.confirm(
      `${item.name} को ${nextStatus ? "Activate" : "Deactivate"} करना चाहते हैं?`
    )) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/super-admin/global-classes/${item._id}/status`,
        { isActive: nextStatus }
      );

      setSuccess(
        response.data?.message || "Global Class Status Update हो गया।"
      );

      await fetchClasses();

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <main style={styles.container}>
      <button type="button" style={styles.button} onClick={onBack}>
        ← Back
      </button>

      <h2 style={styles.heading}>Global Class Master</h2>

      <p>
        यह Class Master सभी Tenants के लिए साझा रहेगा।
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

      <div style={styles.field}>
        <label style={styles.label}>State *</label>
        <input
          style={styles.input}
          value={state}
          onChange={(e) => setState(e.target.value)}
          disabled={submitting}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Board *</label>
        <input
          style={styles.input}
          value={board}
          onChange={(e) => setBoard(e.target.value)}
          disabled={submitting}
        />
      </div>

      <section style={styles.item}>
        <h3>{editingId ? "Update Global Class" : "Create Global Class"}</h3>

        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>Class Number *</label>

            <select
              style={styles.input}
              value={classNumber}
              onChange={(e) => handleClassNumberChange(e.target.value)}
              required
              disabled={submitting}
            >
              <option value="">Select Class</option>

              {[9, 10, 11, 12].map((number) => (
                <option key={number} value={number}>
                  Class {number}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Class Name *</label>

            <input
              style={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: Class 9"
              minLength={2}
              maxLength={50}
              required
              disabled={submitting}
            />
          </div>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={hasStreams}
              onChange={(e) => setHasStreams(e.target.checked)}
              disabled={submitting}
            />
            This Class has Streams
          </label>

          <button
            type="submit"
            style={styles.primary}
            disabled={submitting}
          >
            {submitting
              ? "Please Wait..."
              : editingId
                ? "Update Global Class"
                : "Create Global Class"}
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

      <section style={{ marginTop: "24px" }}>
        <h3>Global Classes</h3>

        {loading && <p>Loading Classes...</p>}

        {!loading && classes.length === 0 && (
          <p>No Global Classes found.</p>
        )}

        {!loading && classes.map((item) => (
          <article key={item._id} style={styles.item}>
            <strong>
              {item.name} (Class {item.classNumber})
            </strong>

            <p>
              State: {item.state} | Board: {item.board}
            </p>

            <p>
              Streams: {item.hasStreams ? "Enabled" : "Disabled"}
            </p>

            <p>
              Status: {item.isActive ? "Active" : "Inactive"}
            </p>

            <button
              type="button"
              style={styles.button}
              onClick={() => handleEdit(item)}
              disabled={!item.isActive || submitting}
            >
              Update Class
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
        style={{ ...styles.button, marginTop: "22px" }}
        onClick={onHome}
      >
        Home – Super Admin Dashboard
      </button>
    </main>
  );
}

export default ManageGlobalClasses;
