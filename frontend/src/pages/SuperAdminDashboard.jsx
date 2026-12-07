
import { useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

function SuperAdminDashboard({ admin, onLogout, onAction }) {
  const [screen, setScreen] = useState("main");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const managementMenus = {
    schools: {
      title: "Schools Management",
      actions: [
        { label: "📋 View Schools", action: "view-schools" },
        { label: "➕ Add School", action: "add-school" },
        { label: "🗑️ Deactivate School", action: "delete-school" },
        { label: "✏️ Update School", action: "update-school" }
      ]
    },

    admins: {
      title: "School Admin Management",
      actions: [
        { label: "📋 View School Admins", action: "view-school-admins" },
        { label: "➕ Add School Admin", action: "add-school-admin" },
        { label: "✏️ Update School Admin", action: "update-school-admin" },
        {
          label: "🔄 Activate / Deactivate School Admin",
          action: "manage-school-admin-status"
        }
      ]
    },

    superadmins: {
      title: "Super Admin Management",
      actions: [
        { label: "➕ Add Super Admin", action: "add-super-admin" },
        { label: "🗑️ Delete Super Admin", action: "delete-super-admin" },
        { label: "✏️ Update Super Admin", action: "update-super-admin" }
      ]
    },

    academic: {
      title: "Academic Master Data",
      actions: [
        {
          label: "🌐 Global Class Master",
          action: "manage-global-classes"
        },
        {
          label: "🌐 Global Stream Master",
          action: "manage-global-streams"
        },
        { label: "📚 Manage Classes (Old)", action: "manage-classes" },
        { label: "📖 Manage Sections", action: "manage-sections" },
        { label: "🎓 Manage Streams (Old)", action: "manage-streams" },
        {
          label: "🌐 Global Subject Master",
          action: "manage-global-subjects"
        },
        { label: "📘 Manage Subjects (Old)", action: "manage-subjects" },
        {
          label: "📚 Manage JAC Chapters",
          action: "manage-chapters"
        }
      ]
    }
  };

  const handleAction = async (action) => {
    setError("");

    if (action === "add-super-admin") {
      const name = window.prompt("New Super Admin Name:");
      if (!name?.trim()) return;

      const email = window.prompt("New Super Admin Email:");
      if (!email?.trim()) return;

      const password = window.prompt(
        "New Super Admin Password (minimum 12 characters):"
      );

      if (!password) return;

      if (password.length < 12) {
        setError("Password कम से कम 12 characters का होना चाहिए।");
        return;
      }

      try {
        setLoading(true);

        const token = sessionStorage.getItem("superadmin_token");

        const response = await axios.post(
          `${API_URL}/super-admin/create`,
          {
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

        window.alert(
          response.data.message || "Super Admin created successfully."
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to create Super Admin."
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    if (
      action === "delete-super-admin" ||
      action === "update-super-admin"
    ) {
      setError("यह सुविधा अभी backend में उपलब्ध नहीं है।");
      return;
    }

    if (typeof onAction === "function") {
      onAction(action);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("superadmin_token");
    sessionStorage.removeItem("superadmin_user");

    if (onLogout) onLogout();
  };

  const activeMenu = managementMenus[screen];

  return (
    <main style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.heading}>Super Admin Portal</h1>
          <p style={styles.subtitle}>Main Administration</p>
        </div>

        {screen !== "main" && (
          <button
            type="button"
            style={styles.backButton}
            onClick={() => {
              setScreen("main");
              setError("");
            }}
          >
            ← Back
          </button>
        )}
      </header>

      {screen === "main" && (
        <>
          <section style={styles.profile}>
            <h2>Welcome, {admin?.name || "Super Admin"}</h2>
            <p>{admin?.email || ""}</p>

            {admin?.isMaster && (
              <span style={styles.masterLabel}>
                Master Super Admin
              </span>
            )}
          </section>

          <section style={styles.menu}>
            <h2 style={styles.sectionHeading}>
              Main Management
            </h2>

            <button
              type="button"
              style={styles.menuButton}
              onClick={() => setScreen("schools")}
            >
              🏫 Schools Management
            </button>

            <button
              type="button"
              style={styles.menuButton}
              onClick={() => setScreen("admins")}
            >
              👤 School Admin Management
            </button>

            <button
              type="button"
              style={styles.menuButton}
              onClick={() => setScreen("superadmins")}
            >
              🛡️ Super Admin Management
            </button>

            <button
              type="button"
              style={styles.menuButton}
              onClick={() => setScreen("academic")}
            >
              📚 Academic Master Data
            </button>

            <button
              type="button"
              style={styles.logoutButton}
              onClick={handleLogout}
            >
              Logout
            </button>
          </section>
        </>
      )}

      {activeMenu && (
        <section style={styles.menu}>
          <h2 style={styles.sectionHeading}>
            {activeMenu.title}
          </h2>

          {activeMenu.actions.map((item) => (
            <button
              type="button"
              key={item.action}
              style={styles.menuButton}
              disabled={loading}
              onClick={() => handleAction(item.action)}
            >
              {item.label}
            </button>
          ))}
        </section>
      )}

      {error && (
        <p style={styles.error} role="alert">
          {error}
        </p>
      )}

      <footer style={styles.footer}>
        EduPortal | Main Super Admin Portal
      </footer>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    maxWidth: "600px",
    margin: "0 auto",
    padding: "18px",
    background: "#f1f5f9",
    boxSizing: "border-box"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap"
  },
  heading: {
    fontSize: "23px",
    color: "#1e293b",
    margin: 0
  },
  subtitle: {
    color: "#64748b",
    fontSize: "14px"
  },
  profile: {
    background: "#ffffff",
    padding: "18px",
    borderRadius: "12px",
    marginTop: "20px"
  },
  masterLabel: {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: "6px",
    background: "#dbeafe",
    color: "#1d4ed8",
    fontSize: "12px",
    fontWeight: "600"
  },
  menu: {
    marginTop: "24px"
  },
  sectionHeading: {
    fontSize: "19px",
    color: "#334155",
    marginBottom: "16px"
  },
  menuButton: {
    display: "block",
    width: "100%",
    minHeight: "52px",
    marginBottom: "12px",
    padding: "12px 16px",
    textAlign: "left",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#1e293b",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer"
  },
  backButton: {
    minHeight: "44px",
    padding: "0 16px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    cursor: "pointer"
  },
  logoutButton: {
    width: "100%",
    minHeight: "50px",
    marginTop: "12px",
    border: "none",
    borderRadius: "9px",
    background: "#dc2626",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer"
  },
  error: {
    padding: "10px",
    borderRadius: "8px",
    background: "#fee2e2",
    color: "#b91c1c"
  },
  footer: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "12px",
    marginTop: "30px"
  }
};

export default SuperAdminDashboard;
