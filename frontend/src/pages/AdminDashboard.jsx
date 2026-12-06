
import { useState } from "react";

function AdminDashboard({ admin, onLogout, onAction }) {
  const [section, setSection] = useState("main");

  const styles = {
    container: {
      maxWidth: "500px",
      width: "100%",
      margin: "20px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif"
    },
    heading: {
      color: "#12345a",
      textAlign: "center"
    },
    welcome: {
      textAlign: "center",
      color: "#475569",
      marginBottom: "22px"
    },
    section: {
      marginBottom: "20px",
      padding: "14px",
      border: "1px solid #dbe3ed",
      borderRadius: "10px"
    },
    button: {
      width: "100%",
      minHeight: "48px",
      padding: "12px",
      marginTop: "9px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontSize: "15px",
      fontWeight: "600",
      textAlign: "left",
      cursor: "pointer"
    },
    logout: {
      width: "100%",
      minHeight: "48px",
      padding: "12px",
      marginTop: "15px",
      border: "none",
      borderRadius: "8px",
      background: "#dc2626",
      color: "#ffffff",
      fontWeight: "bold",
      cursor: "pointer"
    }
  };

  const openAction = (action) => {
    if (typeof onAction === "function") {
      onAction(action);
    }
  };

  const handleBack = () => {
    setSection("main");
  };

  if (section === "teacher") {
    return (
      <main style={styles.container}>
        <button style={styles.button} onClick={handleBack}>
          ← Back to Dashboard
        </button>

        <h2 style={styles.heading}>Manage Teacher</h2>

        <button
          style={styles.button}
          onClick={() => openAction("create-teacher")}
        >
          I. Add Teacher
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("delete-teacher")}
        >
          II. Delete Teacher
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("update-teacher")}
        >
          III. Update Teacher
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("view-teachers")}
        >
          IV. View Teacher
        </button>
      </main>
    );
  }

  if (section === "clerk") {
    return (
      <main style={styles.container}>
        <button style={styles.button} onClick={handleBack}>
          ← Back to Dashboard
        </button>

        <h2 style={styles.heading}>Manage Clerk</h2>

        <button
          style={styles.button}
          onClick={() => openAction("add-clerk")}
        >
          I. Add Clerk
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("delete-clerk")}
        >
          II. Delete Clerk
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("update-clerk")}
        >
          III. Update Clerk
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("view-clerks")}
        >
          IV. View Clerk
        </button>

        <p style={{ color: "#64748b", fontSize: "13px" }}>
          Clerk Backend और स्क्रीन बाद में बनाए जाएँगे।
        </p>
      </main>
    );
  }

  if (section === "students") {
    return (
      <main style={styles.container}>
        <button style={styles.button} onClick={handleBack}>
          ← Back to Dashboard
        </button>

        <h2 style={styles.heading}>Manage Students</h2>

        <button
          style={styles.button}
          onClick={() => openAction("add-student")}
        >
          I. Add Student
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("view-students")}
        >
          II. View Students
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("view-students")}
        >
          III. Update Student
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("delete-student")}
        >
          IV. Delete / Deactivate Student
        </button>

        <button
          style={styles.button}
          onClick={() => openAction("assign-student-subjects")}
        >
          V. Assign Student Subjects
        </button>
      </main>
    );
  }

  return (
    <main style={styles.container}>
      <h1 style={styles.heading}>Admin Dashboard</h1>

      <p style={styles.welcome}>
        Welcome, {admin?.name || "Administrator"}
      </p>

      <section style={styles.section}>
        <h3>1. Manage Teacher</h3>

        <button
          style={styles.button}
          onClick={() => setSection("teacher")}
        >
          Manage Teacher →
        </button>
      </section>

      <section style={styles.section}>
        <h3>2. Manage Clerk</h3>

        <button
          style={styles.button}
          onClick={() => setSection("clerk")}
        >
          Manage Clerk →
        </button>
      </section>

      <section style={styles.section}>
        <h3>3. Manage Students</h3>

        <button
          style={styles.button}
          onClick={() => setSection("students")}
        >
          Manage Students →
        </button>
      </section>

      <section style={styles.section}>
        <h3>4. Teacher Assignments</h3>

        <button
          style={styles.button}
          onClick={() => openAction("teacher-assignments")}
        >
          Teacher Assignments →
        </button>
      </section>

      <button
        style={styles.logout}
        onClick={onLogout}
      >
        5. Logout
      </button>
    </main>
  );
}

export default AdminDashboard;
