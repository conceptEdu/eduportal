
import React, { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const UpdateSchoolAdmin = ({ onBack }) => {
  const [admins, setAdmins] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("superadmin_token")}`
  });

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/super-admin/school-admins?page=1&limit=100`,
        { headers: getHeaders() }
      );

      setAdmins(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "School Admins की सूची लोड नहीं हो सकी।"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleSelect = (id) => {
    const admin = admins.find((item) => item._id === id);

    setSelectedId(id);
    setName(admin?.name || "");
    setEmail(admin?.email || "");
    setPassword("");
    setMessage("");
    setError("");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!selectedId) {
      setError("पहले School Admin चुनें।");
      return;
    }

    if (name.trim().length < 2) {
      setError("Name कम से कम 2 अक्षर का होना चाहिए।");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Valid Email दर्ज करें।");
      return;
    }

    if (password && password.length < 12) {
      setError("नया Password कम से कम 12 अक्षर का होना चाहिए।");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase()
      };

      if (password) {
        payload.password = password;
      }

      await axios.put(
        `${API_URL}/super-admin/school-admins/${selectedId}`,
        payload,
        { headers: getHeaders() }
      );

      setMessage("School Admin की जानकारी सफलतापूर्वक अपडेट हुई।");
      setPassword("");
      await fetchAdmins();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "School Admin अपडेट नहीं हो सका।"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Update School Admin</h2>

      {loading && <p>Loading School Admins...</p>}

      {error && <p style={styles.error}>{error}</p>}
      {message && <p style={styles.success}>{message}</p>}

      <label style={styles.label}>Select School Admin</label>

      <select
        value={selectedId}
        onChange={(e) => handleSelect(e.target.value)}
        style={styles.input}
      >
        <option value="">-- Select Admin --</option>

        {admins.map((admin) => (
          <option key={admin._id} value={admin._id}>
            {admin.name} ({admin.email})
          </option>
        ))}
      </select>

      {selectedId && (
        <form onSubmit={handleUpdate}>
          <label style={styles.label}>Admin Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={styles.input}
            required
          />

          <label style={styles.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            required
          />

          <label style={styles.label}>New Password (Optional)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            placeholder="नया Password, कम से कम 12 अक्षर"
            autoComplete="new-password"
          />

          <button
            type="submit"
            style={styles.primaryButton}
            disabled={saving}
          >
            {saving ? "Updating..." : "Update Admin"}
          </button>
        </form>
      )}

      {!loading && admins.length === 0 && (
        <p style={styles.info}>कोई School Admin उपलब्ध नहीं है।</p>
      )}

      <button
        type="button"
        style={styles.secondaryButton}
        onClick={() => onBack && onBack()}
      >
        Home
      </button>
    </div>
  );
};

const styles = {
  container: {
    width: "100%",
    maxWidth: "500px",
    margin: "20px auto",
    padding: "16px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif"
  },
  heading: {
    textAlign: "center",
    fontSize: "22px",
    marginBottom: "20px"
  },
  label: {
    display: "block",
    marginTop: "14px",
    marginBottom: "6px",
    fontWeight: "bold"
  },
  input: {
    width: "100%",
    padding: "12px",
    boxSizing: "border-box",
    border: "1px solid #ccc",
    borderRadius: "6px",
    fontSize: "15px"
  },
  primaryButton: {
    width: "100%",
    padding: "12px",
    marginTop: "20px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontSize: "16px",
    cursor: "pointer"
  },
  secondaryButton: {
    width: "100%",
    padding: "12px",
    marginTop: "14px",
    background: "#fff",
    border: "1px solid #777",
    borderRadius: "6px",
    cursor: "pointer"
  },
  error: {
    color: "red",
    padding: "8px 0"
  },
  success: {
    color: "green",
    padding: "8px 0"
  },
  info: {
    textAlign: "center",
    padding: "12px"
  }
};

export default UpdateSchoolAdmin;
