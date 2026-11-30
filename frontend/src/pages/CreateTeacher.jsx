import { useState } from "react";
import api from "../services/api";

function CreateTeacher({ onBack, onHome }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (name.trim().length < 2) {
      setError("Teacher का नाम कम-से-कम 2 अक्षर का होना चाहिए।");
      return;
    }

    if (password.length < 12) {
      setError("Password कम-से-कम 12 अक्षर का होना चाहिए।");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/create-teacher", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password
      });

      setMessage(
        response.data.message || "Teacher successfully created."
      );

      setName("");
      setEmail("");
      setPassword("");

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Teacher create नहीं हो पाया।"
      );
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    container: {
      maxWidth: "450px",
      width: "100%",
      margin: "20px auto",
      padding: "20px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif"
    },
    heading: {
      color: "#12345a",
      textAlign: "center",
      marginBottom: "20px"
    },
    label: {
      display: "block",
      marginTop: "15px",
      marginBottom: "7px",
      fontWeight: "600"
    },
    input: {
      width: "100%",
      padding: "13px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      boxSizing: "border-box",
      fontSize: "16px"
    },
    button: {
      width: "100%",
      padding: "14px",
      marginTop: "20px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "white",
      fontSize: "16px",
      fontWeight: "bold",
      cursor: "pointer"
    },
    navigation: {
      display: "flex",
      gap: "10px",
      marginBottom: "20px"
    },
    navButton: {
      flex: 1,
      padding: "11px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "bold",
      cursor: "pointer"
    }
  };

  return (
    <main style={styles.container}>

      <div style={styles.navigation}>
        <button
          type="button"
          style={styles.navButton}
          onClick={onBack}
        >
          ← Back
        </button>

        <button
          type="button"
          style={styles.navButton}
          onClick={onHome}
        >
          Home
        </button>
      </div>

      <h2 style={styles.heading}>
        Add New Teacher
      </h2>

      <form onSubmit={handleSubmit}>

        <label style={styles.label}>
          Teacher Name
        </label>

        <input
          style={styles.input}
          type="text"
          placeholder="Enter teacher name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          minLength={2}
          required
        />

        <label style={styles.label}>
          Email Address
        </label>

        <input
          style={styles.input}
          type="email"
          placeholder="Enter email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label style={styles.label}>
          Password
        </label>

        <input
          style={styles.input}
          type="password"
          placeholder="Minimum 12 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={12}
          required
        />

        {error && (
          <p style={{ color: "#dc2626", marginTop: "15px" }}>
            {error}
          </p>
        )}

        {message && (
          <p style={{ color: "#15803d", marginTop: "15px" }}>
            {message}
          </p>
        )}

        <button
          type="submit"
          style={styles.button}
          disabled={loading}
        >
          {loading ? "Creating Teacher..." : "Add Teacher"}
        </button>

      </form>
    </main>
  );
}

export default CreateTeacher;
