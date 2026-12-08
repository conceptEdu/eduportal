
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) => {
  if (!error.response) {
    return error.message === "Network Error"
      ? "Backend से संपर्क नहीं हो पाया।"
      : error.message || "Request सफल नहीं हुआ।";
  }

  return `API Error (${error.response.status}): ${
    error.response.data?.message ||
    error.response.data?.error ||
    error.response.statusText
  }`;
};

function ManageGlobalClasses({ onBack, onHome }) {
  const [state, setState] = useState("Jharkhand");
  const [board, setBoard] = useState("JAC");

  const [classes, setClasses] = useState([]);
  const [classNumber, setClassNumber] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastLoaded, setLastLoaded] = useState("");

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
      color: "#12345a",
      marginBottom: "8px"
    },
    description: {
      textAlign: "center",
      color: "#64748b",
      marginBottom: "22px"
    },
    input: {
      width: "100%",
      minHeight: "46px",
      padding: "10px 13px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      background: "#ffffff",
      fontSize: "15px",
      color: "#1e293b"
    },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "8px",
      fontSize: "14px",
      color: "#334155"
    },
    field: {
      marginBottom: "17px"
    },
    primary: {
      width: "100%",
      minHeight: "48px",
      border: "none",
      borderRadius: "7px",
      background: "#12345a",
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: "15px",
      cursor: "pointer"
    },
    secondary: {
      width: "100%",
      minHeight: "44px",
      padding: "10px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    message: {
      padding: "11px",
      margin: "12px 0",
      borderRadius: "7px",
      fontSize: "14px"
    },
    listItem: {
      padding: "13px 0",
      borderBottom: "1px solid #dbe3ed"
    },
    itemTitle: {
      fontWeight: "700",
      color: "#12345a",
      fontSize: "16px"
    },
    itemDetails: {
      color: "#64748b",
      fontSize: "13px",
      marginTop: "6px",
      lineHeight: "1.7"
    },
    actionRow: {
      display: "flex",
      gap: "8px",
      marginTop: "10px"
    },
    smallButton: {
      flex: 1,
      minHeight: "38px",
      padding: "7px",
      border: "1px solid #cbd5e1",
      borderRadius: "6px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      fontSize: "13px",
      cursor: "pointer"
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setClassNumber("");
  };

  const fetchClasses = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    if (!token) {
      setClasses([]);
      setError("Super Admin Token नहीं मिला। दोबारा Login करें।");
      setLoading(false);
      return;
    }

    try {
      const response = await api.get(
        "/super-admin/global-classes",
        { params: { state, board } }
      );

      const records = response.data?.data;

      if (!Array.isArray(records)) {
        throw new Error("Backend Response में सही data नहीं मिला।");
      }

      setClasses(records);
      setLastLoaded(new Date().toLocaleTimeString());

      if (records.length === 0) {
        setSuccess("इस State और Board के लिए कोई Global Class नहीं मिली।");
      }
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

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const number = Number(classNumber);

    if (!Number.isInteger(number) || number < 1 || number > 12) {
      setError("Class Number 1 से 12 के बीच होना चाहिए।");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        state: state.trim(),
        board: board.trim(),
        classNumber: number,
        hasStreams: number === 11 || number === 12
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
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleStatus = async (item) => {
    const nextStatus = !item.isActive;

    const confirmed = window.confirm(
      `Class ${item.classNumber} को ${
        nextStatus ? "Activate" : "Deactivate"
      } करना चाहते हैं?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/super-admin/global-classes/${item._id}/status`,
        { isActive: nextStatus }
      );

      setSuccess(
        response.data?.message || "Status Update हो गया।"
      );

      await fetchClasses();

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <main style={styles.container}>

      <button
        type="button"
        style={styles.secondary}
        onClick={onBack}
      >
        ← Back
      </button>

      <h2 style={styles.heading}>Global Class Master</h2>

      <p style={styles.description}>
        Common Classes for All Schools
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

      <form onSubmit={handleSubmit}>

        <div style={styles.field}>
          <label style={styles.label}>State *</label>

          <input
            style={styles.input}
            value={state}
            onChange={(e) => setState(e.target.value)}
            required
            disabled={submitting || loading}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Board *</label>

          <input
            style={styles.input}
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            required
            disabled={submitting || loading}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Class Number *</label>

          <input
            type="number"
            style={styles.input}
            value={classNumber}
            onChange={(e) => setClassNumber(e.target.value)}
            placeholder="Example: 1"
            min="1"
            max="12"
            step="1"
            required
            disabled={submitting}
          />
        </div>

        <div
          style={{
            ...styles.message,
            background: "#eaf2ff",
            color: "#12345a"
          }}
        >
          Streams: {
            classNumber === "11" || classNumber === "12"
              ? "Enabled"
              : classNumber
                ? "Disabled"
                : "Class Number भरने पर निर्धारित होगा"
          }
        </div>

        <button
          type="submit"
          style={styles.primary}
          disabled={submitting}
        >
          {submitting
            ? "Please Wait..."
            : editingId
              ? "Update Global Class"
              : "Add Global Class"}
        </button>

        {editingId && (
          <button
            type="button"
            style={{ ...styles.secondary, marginTop: "9px" }}
            onClick={resetForm}
            disabled={submitting}
          >
            Cancel Update
          </button>
        )}

      </form>

      <hr
        style={{
          margin: "26px 0",
          border: "none",
          borderTop: "1px solid #cbd5e1"
        }}
      />

      <h3 style={styles.heading}>Global Class List</h3>

      <button
        type="button"
        style={styles.primary}
        onClick={fetchClasses}
        disabled={loading || submitting}
      >
        {loading ? "Loading..." : "↻ Refresh / Load Classes"}
      </button>

      <p style={{ textAlign: "center", color: "#64748b" }}>
        Total Global Classes: {classes.length}
        {lastLoaded && (
          <>
            <br />
            Last Loaded: {lastLoaded}
          </>
        )}
      </p>

      {loading && (
        <p style={{ textAlign: "center" }}>
          Loading Classes...
        </p>
      )}

      {!loading && !error && classes.length === 0 && (
        <p style={{ textAlign: "center" }}>
          No Global Classes found.
        </p>
      )}

      {!loading && classes.map((item) => (
        <div key={item._id} style={styles.listItem}>

          <div style={styles.itemTitle}>
            Class {item.classNumber}
          </div>

          <div style={styles.itemDetails}>
            State: {item.state} | Board: {item.board}
            <br />
            Streams: {item.hasStreams ? "Enabled" : "Disabled"}
            <br />
            Status: {item.isActive ? "Active" : "Inactive"}
          </div>

          <div style={styles.actionRow}>

            <button
              type="button"
              style={styles.smallButton}
              onClick={() => handleEdit(item)}
              disabled={!item.isActive || submitting}
            >
              Update
            </button>

            <button
              type="button"
              style={styles.smallButton}
              onClick={() => handleStatus(item)}
              disabled={submitting}
            >
              {item.isActive ? "Deactivate" : "Activate"}
            </button>

          </div>
        </div>
      ))}

      <button
        type="button"
        style={{ ...styles.secondary, marginTop: "25px" }}
        onClick={onHome}
      >
        Home – Super Admin Dashboard
      </button>

    </main>
  );
}

export default ManageGlobalClasses;
