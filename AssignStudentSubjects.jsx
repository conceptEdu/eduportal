
import { useEffect, useState } from "react";
import api from "../services/api";

function AssignStudentSubjects({
  student,
  onBack,
  onHome
}) {
  const [subjects, setSubjects] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const recordType = student?.recordType;
  const classId = student?.classId?._id || student?.classId;
  const streamId = student?.streamId?._id || student?.streamId || "";

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      if (!student?._id || !classId || !recordType) {
        setError("Student details incomplete हैं।");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const params = {};

        if (streamId) {
          params.streamId = streamId;
        }

        const [subjectResponse, assignedResponse] =
          await Promise.all([
            api.get(`/subjects/class/${classId}`, { params }),
            api.get(
              `/students/${student._id}/${recordType}/subjects`
            )
          ]);

        if (!active) return;

        const subjectList = subjectResponse.data?.data || [];

        const assignedSubjects =
          assignedResponse.data?.data?.selectedSubjects || [];

        setSubjects(subjectList);

        setSelectedIds(
          assignedSubjects.map((subject) =>
            String(subject._id)
          )
        );

      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          "Subjects load नहीं हो सके।"
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [student?._id, recordType, classId, streamId]);

  const handleToggle = (subject) => {
    setError("");
    setSuccess("");

    const id = String(subject._id);

    setSelectedIds((previous) => {
      const alreadySelected = previous.includes(id);

      if (alreadySelected) {
        return previous.filter((item) => item !== id);
      }

      const key = String(subject.key || "").toUpperCase();

      const selectedKeys = previous.map((selectedId) => {
        const existing = subjects.find(
          (item) => String(item._id) === selectedId
        );

        return String(existing?.key || "").toUpperCase();
      });

      if (
        (key === "MAT" && selectedKeys.includes("BIO")) ||
        (key === "BIO" && selectedKeys.includes("MAT"))
      ) {
        setError(
          "Mathematics और Biology में से केवल एक विषय चुन सकते हैं।"
        );

        return previous;
      }

      return [...previous, id];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.put(
        `/students/${student._id}/${recordType}/subjects`,
        {
          subjectIds: selectedIds
        }
      );

      setSuccess(
        response.data?.message ||
        "Subjects successfully saved."
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Subjects save नहीं हो सके।"
      );
    } finally {
      setSaving(false);
    }
  };

  const styles = {
    container: {
      maxWidth: "550px",
      width: "100%",
      margin: "15px auto",
      padding: "15px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    button: {
      width: "100%",
      minHeight: "44px",
      padding: "10px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    student: {
      marginTop: "15px",
      padding: "14px",
      border: "1px solid #dbe3ed",
      borderRadius: "9px",
      background: "#f8fafc"
    },
    subject: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      padding: "12px",
      marginTop: "9px",
      border: "1px solid #dbe3ed",
      borderRadius: "8px",
      background: "#ffffff"
    },
    checkbox: {
      width: "20px",
      height: "20px"
    },
    message: {
      padding: "11px",
      marginTop: "12px",
      borderRadius: "8px",
      fontSize: "14px"
    }
  };

  return (
    <main style={styles.container}>
      <button
        style={styles.button}
        onClick={onBack}
      >
        ← Back to Student List
      </button>

      <h2 style={{ textAlign: "center" }}>
        Assign Student Subjects
      </h2>

      <section style={styles.student}>
        <strong>{student?.name || "Student"}</strong>

        <p>
          Admission No: {student?.admissionNumber || "N/A"}
        </p>

        <p>
          Class: {student?.classId?.name || "N/A"}
        </p>

        <p>
          Section: {student?.sectionId?.name || "N/A"}
        </p>

        {student?.streamId?.name && (
          <p>
            Stream: {student.streamId.name}
          </p>
        )}

        <p>
          Registration: {recordType || "N/A"}
        </p>
      </section>

      <h3>Available Subjects</h3>

      {loading ? (
        <p>Loading Subjects...</p>
      ) : subjects.length === 0 ? (
        <p>No subjects available for this Class/Stream.</p>
      ) : (
        subjects.map((subject) => (
          <label
            key={subject._id}
            style={styles.subject}
          >
            <input
              type="checkbox"
              style={styles.checkbox}
              checked={selectedIds.includes(
                String(subject._id)
              )}
              onChange={() => handleToggle(subject)}
            />

            <span>
              <strong>{subject.name}</strong>
              <br />
              <small>
                Key: {subject.key || "N/A"}
              </small>
            </span>
          </label>
        ))
      )}

      <p>
        Selected Subjects: <strong>{selectedIds.length}</strong>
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

      <button
        style={{
          ...styles.button,
          marginTop: "15px",
          background: "#12345a",
          color: "#ffffff"
        }}
        disabled={loading || saving || subjects.length === 0}
        onClick={handleSave}
      >
        {saving ? "Saving..." : "Save / Update Subjects"}
      </button>

      <button
        style={{
          ...styles.button,
          marginTop: "10px"
        }}
        onClick={onHome}
      >
        Home – Admin Dashboard
      </button>
    </main>
  );
}

export default AssignStudentSubjects;
      
