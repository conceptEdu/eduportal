
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getToken = () => sessionStorage.getItem("superadmin_token");

function ManageGlobalSubjects({ onBack, onHome }) {
  const [state, setState] = useState("Jharkhand");
  const [board, setBoard] = useState("JAC");
  const [academicSession, setAcademicSession] = useState("2026-27");
  const [classNumber, setClassNumber] = useState("9");
  const [stream, setStream] = useState("General");

  const [name, setName] = useState("");
  const [subjectCode, setSubjectCode] = useState("");

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);

  const isSeniorClass = ["11", "12"].includes(classNumber);

  const headers = {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json"
  };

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
      fontSize: "22px",
      margin: "18px 0"
    },
    label: {
      display: "block",
      fontWeight: "600",
      fontSize: "14px",
      marginBottom: "7px"
    },
    input: {
      width: "100%",
      minHeight: "45px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "15px"
    },
    field: {
      marginBottom: "14px"
    },
    button: {
      width: "100%",
      minHeight: "45px",
      padding: "10px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    saveButton: {
      width: "100%",
      minHeight: "48px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontSize: "15px",
      fontWeight: "bold",
      cursor: "pointer"
    },
    message: {
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "12px",
      fontSize: "14px"
    },
    subject: {
      padding: "13px",
      marginBottom: "10px",
      border: "1px solid #e2e8f0",
      borderRadius: "9px",
      background: "#ffffff"
    },
    subjectTitle: {
      fontWeight: "bold",
      fontSize: "15px"
    },
    subjectCode: {
      fontSize: "13px",
      color: "#64748b",
      marginTop: "5px"
    },
    smallButton: {
      minHeight: "36px",
      padding: "7px 12px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      background: "#f8fafc",
      cursor: "pointer",
      fontWeight: "600"
    }
  };

  const getParams = () => ({
    state,
    board,
    academicSession,
    classNumber,
    stream
  });

  // Load Global Subjects
  const fetchSubjects = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/super-admin/global-subjects`,
        {
          headers,
          params: getParams()
        }
      );

      const data = response.data?.data;

      setSubjects(
        Array.isArray(data)
          ? data
          : data?.subjects || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Global Subjects load नहीं हो सके।"
      );
      setSubjects([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, [state, board, academicSession, classNumber, stream]);

  // Change Class
  const handleClassChange = (value) => {
    setClassNumber(value);
    setStream(["11", "12"].includes(value) ? "Arts" : "General");
    setName("");
    setSubjectCode("");
    setEditingId(null);
    setError("");
    setSuccess("");
  };

  // Add or Update Subject
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!state.trim() || !board.trim() || !academicSession.trim()) {
      setError("State, Board और Academic Session आवश्यक हैं।");
      return;
    }

    if (!name.trim() || !subjectCode.trim()) {
      setError("Subject Name और Subject Code भरें।");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...getParams(),
        name: name.trim(),
        subjectCode: subjectCode.trim().toUpperCase()
      };

      if (editingId) {
        const response = await axios.put(
          `${API_URL}/super-admin/global-subjects/${editingId}`,
          {
            name: payload.name,
            subjectCode: payload.subjectCode
          },
          { headers }
        );

        setSuccess(
          response.data?.message || "Subject updated successfully."
        );

        setEditingId(null);
      } else {
        const response = await axios.post(
          `${API_URL}/super-admin/global-subjects`,
          payload,
          { headers }
        );

        setSuccess(
          response.data?.message || "Subject added successfully."
        );
      }

      // Keep curriculum selection; clear only Subject Name and Code
      setName("");
      setSubjectCode("");

      await fetchSubjects();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Subject Save नहीं हो सका।"
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit Subject
  const handleEdit = (subject) => {
    setEditingId(subject._id);
    setName(subject.name);
    setSubjectCode(subject.subjectCode);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Cancel Edit
  const cancelEdit = () => {
    setEditingId(null);
    setName("");
    setSubjectCode("");
    setError("");
  };

  // Activate / Deactivate
  const handleStatus = async (subject) => {
    const nextStatus = !subject.isActive;

    const confirmed = window.confirm(
      `${subject.name} को ${nextStatus ? "Activate" : "Deactivate"} करना चाहते हैं?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await axios.patch(
        `${API_URL}/super-admin/global-subjects/${subject._id}/status`,
        { isActive: nextStatus },
        { headers }
      );

      setSuccess(
        response.data?.message || "Subject status updated."
      );

      await fetchSubjects();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Subject Status Update नहीं हुआ।"
      );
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
        Global Subject Master
      </h2>

      <p style={{ textAlign: "center", color: "#64748b" }}>
        Common Curriculum Subjects for All Schools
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
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Board *</label>
          <input
            style={styles.input}
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            required
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Academic Session *</label>
          <input
            style={styles.input}
            value={academicSession}
            onChange={(e) => setAcademicSession(e.target.value)}
            placeholder="2026-27"
            required
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Class *</label>
          <select
            style={styles.input}
            value={classNumber}
            onChange={(e) => handleClassChange(e.target.value)}
          >
            <option value="9">Class 9</option>
            <option value="10">Class 10</option>
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Stream *</label>

          <select
            style={styles.input}
            value={stream}
            onChange={(e) => {
              setStream(e.target.value);
              setName("");
              setSubjectCode("");
              setEditingId(null);
              setSuccess("");
            }}
            disabled={!isSeniorClass}
          >
            {isSeniorClass ? (
              <>
                <option value="Arts">Arts</option>
                <option value="Science">Science</option>
                <option value="Commerce">Commerce</option>
              </>
            ) : (
              <option value="General">General</option>
            )}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Subject Name *</label>
          <input
            style={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Example: Mathematics"
            maxLength={100}
            required
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Subject Code *</label>
          <input
            style={styles.input}
            value={subjectCode}
            onChange={(e) =>
              setSubjectCode(e.target.value.toUpperCase())
            }
            placeholder="Example: MTH"
            maxLength={30}
            required
          />
        </div>

        <button
          type="submit"
          style={{
            ...styles.saveButton,
            opacity: saving ? 0.7 : 1
          }}
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editingId
              ? "Update Subject"
              : "Add Subject"}
        </button>

        {editingId && (
          <button
            type="button"
            style={{ ...styles.button, marginTop: "9px" }}
            onClick={cancelEdit}
          >
            Cancel Edit
          </button>
        )}
      </form>

      <hr style={{ margin: "24px 0", borderColor: "#e2e8f0" }} />

      <h3>
        Subject List
      </h3>

      <p style={{ color: "#64748b", fontSize: "13px" }}>
        {state} | {board} | {academicSession} | Class {classNumber} | {stream}
      </p>

      {loading && <p>Loading Subjects...</p>}

      {!loading && subjects.length === 0 && (
        <p style={{ color: "#64748b" }}>
          इस चयन के लिए अभी कोई Subject दर्ज नहीं है।
        </p>
      )}

      {!loading && subjects.map((subject) => (
        <div key={subject._id} style={styles.subject}>
          <div style={styles.subjectTitle}>
            {subject.name}
          </div>

          <div style={styles.subjectCode}>
            Code: {subject.subjectCode}
          </div>

          <div style={{ marginTop: "8px", fontSize: "12px" }}>
            Status: {subject.isActive ? "Active" : "Inactive"}
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
            <button
              type="button"
              style={styles.smallButton}
              onClick={() => handleEdit(subject)}
            >
              Edit
            </button>

            <button
              type="button"
              style={styles.smallButton}
              onClick={() => handleStatus(subject)}
            >
              {subject.isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        style={{ ...styles.button, marginTop: "18px" }}
        onClick={onHome}
      >
        Home – Super Admin Dashboard
      </button>
    </main>
  );
}

export default ManageGlobalSubjects;
