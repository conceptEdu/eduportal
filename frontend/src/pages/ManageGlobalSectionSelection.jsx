
import { useEffect, useState } from "react";
import api from "../services/api";

function ManageGlobalSectionSelection({ onBack, onHome }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [sections, setSections] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingSections, setLoadingSections] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const styles = {
    container: {
      maxWidth: "520px",
      width: "100%",
      margin: "15px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    heading: {
      textAlign: "center",
      fontSize: "21px",
      margin: "18px 0"
    },
    label: {
      display: "block",
      fontWeight: "600",
      fontSize: "14px",
      marginBottom: "7px"
    },
    select: {
      width: "100%",
      minHeight: "46px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "15px"
    },
    field: {
      marginBottom: "18px"
    },
    card: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      padding: "14px",
      border: "1px solid #e2e8f0",
      borderRadius: "9px",
      marginBottom: "10px",
      background: "#ffffff"
    },
    checkbox: {
      width: "21px",
      height: "21px",
      flexShrink: 0
    },
    sectionName: {
      fontSize: "16px",
      fontWeight: "700"
    },
    button: {
      width: "100%",
      minHeight: "46px",
      padding: "10px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontSize: "14px",
      fontWeight: "600",
      cursor: "pointer"
    },
    saveButton: {
      width: "100%",
      minHeight: "48px",
      marginTop: "15px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontSize: "15px",
      fontWeight: "700",
      cursor: "pointer"
    },
    message: {
      padding: "12px",
      marginBottom: "14px",
      borderRadius: "8px",
      fontSize: "14px"
    },
    summary: {
      padding: "12px",
      background: "#eff6ff",
      borderRadius: "8px",
      marginBottom: "14px",
      fontSize: "14px"
    }
  };

  // Load School Classes
  useEffect(() => {
    let active = true;

    const fetchClasses = async () => {
      try {
        const response = await api.get("/classes");

        if (active) {
          setClasses(response.data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Classes load नहीं हो सकीं।"
          );
        }
      } finally {
        if (active) setLoadingClasses(false);
      }
    };

    fetchClasses();

    return () => {
      active = false;
    };
  }, []);

  // Load Global Sections for selected Class
  useEffect(() => {
    if (!classId) {
      setSections([]);
      setSelectedIds([]);
      return;
    }

    let active = true;

    const fetchSections = async () => {
      setLoadingSections(true);
      setError("");
      setSuccess("");
      setSections([]);
      setSelectedIds([]);

      try {
        const response = await api.get(
          "/sections/global-selections",
          { params: { classId } }
        );

        if (!active) return;

        const items = response.data?.data?.sections || [];

        setSections(items);
        setSelectedIds(
          items
            .filter((item) => item.isSelected)
            .map((item) => item._id)
        );
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Global Sections load नहीं हो सके।"
          );
        }
      } finally {
        if (active) setLoadingSections(false);
      }
    };

    fetchSections();

    return () => {
      active = false;
    };
  }, [classId]);

  const handleCheckbox = (id, checked) => {
    setSelectedIds((previous) =>
      checked
        ? [...previous, id]
        : previous.filter((item) => item !== id)
    );

    setSuccess("");
  };

  const handleSave = async () => {
    if (!classId) {
      setError("पहले Class चुनें।");
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await api.put(
        "/sections/global-selections",
        {
          classId,
          globalSectionIds: selectedIds
        }
      );

      setSuccess(
        response.data?.message ||
        "Global Section Selection सफलतापूर्वक Save हुआ।"
      );

      // Reload saved selections
      const refreshed = await api.get(
        "/sections/global-selections",
        { params: { classId } }
      );

      const items = refreshed.data?.data?.sections || [];

      setSections(items);
      setSelectedIds(
        items
          .filter((item) => item.isSelected)
          .map((item) => item._id)
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Global Section Selection Save नहीं हुआ।"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main style={styles.container}>
      <button
        type="button"
        style={styles.button}
        onClick={onBack}
      >
        ← Back
      </button>

      <h2 style={styles.heading}>
        Manage Global Section Selection
      </h2>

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
        <label style={styles.label}>
          Select Class *
        </label>

        <select
          style={styles.select}
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          disabled={loadingClasses || saving}
        >
          <option value="">
            {loadingClasses ? "Loading Classes..." : "Select Class"}
          </option>

          {classes.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name || `Class ${item.classNumber}`}
            </option>
          ))}
        </select>
      </div>

      {loadingSections && <p>Loading Global Sections...</p>}

      {classId && !loadingSections && sections.length > 0 && (
        <>
          <div style={styles.summary}>
            <strong>Available Global Sections:</strong>{" "}
            {sections.length}
            <br />
            <strong>Selected Sections:</strong>{" "}
            {selectedIds.length}
          </div>

          <h3>Choose Sections</h3>

          {sections.map((item) => (
            <label key={item._id} style={styles.card}>
              <input
                type="checkbox"
                style={styles.checkbox}
                checked={selectedIds.includes(item._id)}
                onChange={(e) =>
                  handleCheckbox(item._id, e.target.checked)
                }
                disabled={saving}
              />

              <span style={styles.sectionName}>
                Section {item.name}
              </span>
            </label>
          ))}

          <button
            type="button"
            style={{
              ...styles.saveButton,
              opacity: saving ? 0.7 : 1
            }}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Section Selection"}
          </button>
        </>
      )}

      {classId && !loadingSections && sections.length === 0 && !error && (
        <div style={styles.summary}>
          Global Section Master में कोई Active Section उपलब्ध नहीं है।
          कृपया Super Admin से संपर्क करें।
        </div>
      )}

      <button
        type="button"
        style={{ ...styles.button, marginTop: "16px" }}
        onClick={onHome}
      >
        Home – Admin Dashboard
      </button>
    </main>
  );
}

export default ManageGlobalSectionSelection;
