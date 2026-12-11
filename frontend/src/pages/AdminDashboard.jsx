
import { useState } from "react";

function AdminDashboard({ admin, onLogout, onAction }) {
  const [section, setSection] = useState("main");

  const openAction = (action) => {
    if (typeof onAction === "function") {
      onAction(action);
    }
  };

  const handleBack = () => setSection("main");

  const styles = {
    container: {
      maxWidth: "520px",
      width: "100%",
      minHeight: "85vh",
      margin: "0 auto",
      padding: "18px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#172b4d"
    },
    header: {
      background: "linear-gradient(135deg, #102f50, #176b87)",
      color: "#ffffff",
      padding: "25px 20px",
      borderRadius: "16px",
      marginBottom: "22px",
      boxShadow: "0 6px 18px rgba(16,47,80,0.18)"
    },
    headerTitle: {
      margin: "0",
      fontSize: "23px",
      fontWeight: "700",
      color: "#ffffff"
    },
    headerText: {
      margin: "9px 0 0",
      fontSize: "14px",
      color: "#ffffff"
    },
    sectionTitle: {
      fontSize: "19px",
      fontWeight: "700",
      margin: "22px 0 12px",
      color: "#12345a"
    },
    menuCard: {
      display: "flex",
      alignItems: "center",
      width: "100%",
      minHeight: "76px",
      padding: "13px",
      marginBottom: "12px",
      border: "1px solid #e2e8f0",
      borderRadius: "13px",
      background: "#ffffff",
      boxShadow: "0 3px 10px rgba(15,23,42,0.045)",
      cursor: "pointer",
      textAlign: "left",
      boxSizing: "border-box"
    },
    iconBox: {
      width: "45px",
      height: "45px",
      minWidth: "45px",
      borderRadius: "12px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#eaf2ff",
      fontSize: "22px",
      marginRight: "13px"
    },
    menuText: {
      flex: 1
    },
    menuTitle: {
      fontSize: "15px",
      fontWeight: "700",
      color: "#183b60"
    },
    menuDescription: {
      marginTop: "5px",
      fontSize: "12px",
      color: "#64748b"
    },
    arrow: {
      fontSize: "22px",
      color: "#64748b",
      marginLeft: "8px"
    },
    backButton: {
      width: "100%",
      minHeight: "45px",
      padding: "11px",
      marginBottom: "18px",
      border: "1px solid #cbd5e1",
      borderRadius: "10px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "700",
      cursor: "pointer",
      textAlign: "left"
    },
    logout: {
      width: "100%",
      minHeight: "48px",
      padding: "12px",
      marginTop: "18px",
      border: "none",
      borderRadius: "11px",
      background: "#dc3545",
      color: "#ffffff",
      fontSize: "15px",
      fontWeight: "700",
      cursor: "pointer"
    },
    footer: {
      textAlign: "center",
      marginTop: "25px",
      fontSize: "12px",
      color: "#94a3b8"
    }
  };

  const menuButton = (icon, title, description, action) => (
    <button
      type="button"
      style={styles.menuCard}
      onClick={action}
    >
      <span style={styles.iconBox}>{icon}</span>

      <span style={styles.menuText}>
        <span style={styles.menuTitle}>{title}</span>
        <div style={styles.menuDescription}>{description}</div>
      </span>

      <span style={styles.arrow}>›</span>
    </button>
  );

  const header = (title, subtitle) => (
    <header style={styles.header}>
      <h1 style={styles.headerTitle}>{title}</h1>
      <p style={styles.headerText}>{subtitle}</p>
    </header>
  );

  const backButton = (
    <button
      type="button"
      style={styles.backButton}
      onClick={handleBack}
    >
      ← Back to Dashboard
    </button>
  );

  if (section === "teacher") {
    return (
      <main style={styles.container}>
        {backButton}
        {header("Manage Teacher", "Teacher account management")}

        {menuButton("➕", "Add Teacher", "Create a new teacher account",
          () => openAction("create-teacher"))}

        {menuButton("🗑️", "Delete Teacher", "Remove a teacher account",
          () => openAction("delete-teacher"))}

        {menuButton("✏️", "Update Teacher", "Edit teacher information",
          () => openAction("update-teacher"))}

        {menuButton("👨‍🏫", "View Teachers", "See all registered teachers",
          () => openAction("view-teachers"))}
      </main>
    );
  }

  if (section === "clerk") {
    return (
      <main style={styles.container}>
        {backButton}
        {header("Manage Clerk", "Clerk account management")}

        {menuButton("➕", "Add Clerk", "Create a clerk account",
          () => openAction("add-clerk"))}

        {menuButton("🗑️", "Delete Clerk", "Remove a clerk account",
          () => openAction("delete-clerk"))}

        {menuButton("✏️", "Update Clerk", "Edit clerk information",
          () => openAction("update-clerk"))}

        {menuButton("👤", "View Clerks", "See all registered clerks",
          () => openAction("view-clerks"))}

        <p style={styles.footer}>
          Clerk Backend और स्क्रीन बाद में बनाए जाएँगे।
        </p>
      </main>
    );
  }

  if (section === "students") {
    return (
      <main style={styles.container}>
        {backButton}
        {header("Manage Students", "Student admission and records")}

        {menuButton("➕", "Add Student", "Register a new student",
          () => openAction("add-student"))}

        {menuButton("👨‍🎓", "View Students", "Search and manage student records",
          () => openAction("view-students"))}

        {menuButton("✏️", "Update Student", "Find and edit student details",
          () => openAction("view-students"))}

        {menuButton("🗑️", "Delete / Deactivate Student", "Manage student status",
          () => openAction("delete-student"))}
      </main>
    );
  }

  return (
    <main style={styles.container}>
      {header(
        "Admin Dashboard",
        `Welcome, ${admin?.name || "Administrator"}`
      )}

      <h2 style={styles.sectionTitle}>Administration</h2>

      {menuButton("👨‍🏫", "Manage Teacher", "Add, update, delete and view teachers",
        () => setSection("teacher"))}

      {menuButton("👤", "Manage Clerk", "Manage clerk accounts",
        () => setSection("clerk"))}

      {menuButton("🎓", "Manage Students", "Admission and student records",
        () => setSection("students"))}

      <h2 style={styles.sectionTitle}>Academic Management</h2>

      {menuButton("📚", "Teacher Assignments", "Assign classes and sections to teachers",
        () => openAction("teacher-assignments"))}

      {menuButton(
         "☑️",
         "Manage Global Section Selection",
         "Select sections class-wise from Global Section Master",
         () => openAction("manage-global-section-selection")
        )}

      {menuButton("📖", "Manage Section Subjects", "Select and update subjects for each class and section",
        () => openAction("manage-section-subjects"))}

      <button
        type="button"
        style={styles.logout}
        onClick={onLogout}
      >
        ↪ Logout
      </button>

      <div style={styles.footer}>
        EduPortal School Management System
      </div>
    </main>
  );
}

export default AdminDashboard;
