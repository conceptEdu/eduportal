
import { useState } from "react";
import api from "../services/api";
import "./TeacherLogin.css";

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/teacher-login", {
        email,
        password
      });

      const { token, user } = response.data;

      if (!token || !user) {
        throw new Error("Invalid server response");
      }

      // केवल Admin को प्रवेश दें
      if (user.role !== "admin") {
        throw new Error(
          "Access denied. केवल Admin Login कर सकता है।"
        );
      }

      sessionStorage.setItem("eduportal_token", token);
      sessionStorage.setItem(
        "eduportal_user",
        JSON.stringify(user)
      );

      onLogin(user);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Admin Login Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="teacher-login-container">
      <form
        className="teacher-login-card"
        onSubmit={handleSubmit}
      >
        <h2>EduPortal Admin Login</h2>

        <p>अपने Administrator Account से Login करें</p>

        {error && (
          <div className="login-error">
            {error}
          </div>
        )}

        <label>Email Address</label>

        <input
          type="email"
          placeholder="Enter Admin Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />

        <label>Password</label>

        <input
          type="password"
          placeholder="Enter Admin Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Admin Login"}
        </button>
      </form>
    </div>
  );
}

export default AdminLogin;
