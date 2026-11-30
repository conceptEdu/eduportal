
import { useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function SuperAdminLogin({ onLogin, onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Email और Password दोनों भरें।");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/super-admin/login`,
        {
          email: email.trim().toLowerCase(),
          password
        }
      );

      const { token, user } = response.data;

      if (!token || !user) {
        throw new Error("Invalid server response.");
      }

      sessionStorage.setItem("superadmin_token", token);
      sessionStorage.setItem(
        "superadmin_user",
        JSON.stringify(user)
      );

      onLogin(user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.container}>
      <section style={styles.loginBox}>
        <div style={styles.icon}>🛡️</div>

        <h1 style={styles.heading}>Super Admin Portal</h1>

        <p style={styles.subtitle}>
          EduPortal Main Administration
        </p>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter Super Admin Email"
            autoComplete="username"
            style={styles.input}
            required
          />

          <label style={styles.label}>Password</label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter Password"
            autoComplete="current-password"
            style={styles.input}
            required
          />

          {error && (
            <p style={styles.error} role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={styles.loginButton}
          >
            {loading ? "Please wait..." : "Super Admin Login"}
          </button>
        </form>

        <button
          type="button"
          onClick={onBack}
          style={styles.backButton}
        >
          ← Back to Home
        </button>

        <p style={styles.footer}>
          Authorized Super Admins Only
        </p>
      </section>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    background: "#f1f5f9",
    boxSizing: "border-box"
  },
  loginBox: {
    width: "100%",
    maxWidth: "400px",
    padding: "28px 22px",
    background: "#ffffff",
    borderRadius: "14px",
    boxShadow: "0 4px 18px rgba(0,0,0,0.08)",
    boxSizing: "border-box"
  },
  icon: {
    fontSize: "42px",
    textAlign: "center"
  },
  heading: {
    textAlign: "center",
    fontSize: "24px",
    margin: "12px 0 6px",
    color: "#1e293b"
  },
  subtitle: {
    textAlign: "center",
    color: "#64748b",
    marginBottom: "28px"
  },
  label: {
    display: "block",
    fontWeight: "600",
    marginBottom: "7px",
    color: "#334155"
  },
  input: {
    width: "100%",
    height: "48px",
    padding: "0 12px",
    marginBottom: "18px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "16px",
    boxSizing: "border-box"
  },
  loginButton: {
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
    color: "#334155",
    fontSize: "15px",
    cursor: "pointer"
  },
  error: {
    color: "#dc2626",
    fontSize: "14px",
    marginBottom: "14px"
  },
  footer: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "12px",
    marginTop: "22px"
  }
};

export default SuperAdminLogin;
