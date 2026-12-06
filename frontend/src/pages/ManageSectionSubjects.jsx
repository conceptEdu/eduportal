
import { useEffect, useState } from "react";
import api from "../services/api";

function ManageSectionSubjects({ onBack, onHome }) {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [classId, setClassId] = useState("");
  const [streamId, setStreamId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedClass = classes.find(
    (item) => item._id === classId
  );

  const hasStreams = Boolean(selectedClass?.hasStreams);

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
      minHeight: "46px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "15px"
    },
    field: {
      marginBottom: "16px"
    },
    button: {
      width: "100%",
      minHeight: "45px",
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
      marginBottom: "14px",
      borderRadius: "8px",
      background: "#fee2e2",
      color: "#991b1b",
      fontSize: "14px"
    },
    success: {
      padding: "12px",
      marginBottom: "14px",
      borderRadius: "8px",
      background: "#dcfce7",
      color: "#166534",
      fontSize: "14px"
    },
    subject: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      padding: "12px",
      border: "1px solid #e2e8f0",
      borderRadius: "8px",
      marginBottom: "9px",
      background: "#ffffff"
    },
    subjectName: {
      fontWeight: "600",
      fontSize: "14px"
    },
    subjectCode: {
      color: "#64748b",
      fontSize: "12px",
      marginTop: "4px"
    },
    summary: {
      padding: "12px",
      background: "#eff6ff",
      borderRadius: "8px",
      marginBottom: "12px",
      fontSize: "14px"
    }
  };

  // Load Classes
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

  // Load Sections and Streams after Class selection
  useEffect(() => {
    if (!classId) {
      setSections([]);
      setStreams([]);
      return;
    }

    let active = true;

    const fetchOptions = async () => {
      setLoadingOptions(true);
      setError("");
      setSuccess("");
      setStreamId("");
      setSectionId("");
      setSubjects([]);
      setSelectedSubjectIds([]);

      try {
        const requests = [
          api.get("/sections", {
            params: { classId }
          })
        ];

        if (hasStreams) {
          requests.push(
            api.get(`/streams/class/${classId}`)
          );
        }

        const responses = await Promise.all(requests);

        if (!active) return;

        setSections(responses[0].data?.data || []);

        if (hasStreams) {
          setStreams(responses[1].data?.data || []);
        } else {
          setStreams([]);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Sections या Streams load नहीं हो सके।"
          );
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    };

    fetchOptions();

    return () => {
      active = false;
    };
  }, [classId, hasStreams]);

  // Load Subjects after Class, Stream and Section selection
  useEffect(() => {
    if (!classId || !sectionId || (hasStreams && !streamId)) {
      setSubjects([]);
      setSelectedSubjectIds([]);
      return;
    }

    let active = true;

    const fetchSubjects = async () => {
      setLoadingSubjects(true);
      setError("");
      setSuccess("");

      try {
        const params = hasStreams ? { streamId } : {};

        const response = await api.get(
          `/school-subjects/${classId}/${sectionId}`,
          { params }
        );

        if (!active) return;

        const data = response.data?.data;

        setSubjects(data?.subjects || []);
        setSelectedSubjectIds(data?.selectedSubjectIds || []);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Subjects load नहीं हो सके।"
          );
          setSubjects([]);
          setSelectedSubjectIds([]);
        }
      } finally {
        if (active) setLoadingSubjects(false);
      }
    };

    fetchSubjects();

    return () => {
      active = false;
    };
  }, [classId, sectionId, streamId, hasStreams]);

  const handleSubjectChange = (subjectId, checked) => {
    setSelectedSubjectIds((previous) => {
      if (checked) {
        return previous.includes(subjectId)
          ? previous
          : [...previous, subjectId];
      }

      return previous.filter((id) => id !== subjectId);
    });

    setSuccess("");
  };

  const handleSelectAll = () => {
    setSelectedSubjectIds(subjects.map((item) => item._id));
    setSuccess("");
  };

  const handleClearAll = () => {
    setSelectedSubjectIds([]);
    setSuccess("");
  };

  const handleSave = async () => {
    if (!classId || !sectionId) {
      setError("Class और Section चुनना अनिवार्य है।");
      return;
    }

    if (hasStreams && !streamId) {
      setError("Stream चुनना अनिवार्य है।");
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const params = hasStreams ? { streamId } : {};

      const response = await api.put(
        `/school-subjects/${classId}/${sectionId}`,
        {
          subjectIds: selectedSubjectIds
        },
        { params }
      );

      const data = response.data?.data;

      setSubjects(data?.subjects || []);
      setSelectedSubjectIds(data?.selectedSubjectIds || []);

      setSuccess(
        response.data?.message ||
        "Section Subjects सफलतापूर्वक अपडेट हुए।"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Subjects Save नहीं हो सके।"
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
        Manage Section Subjects
      </h2>

      {error && (
        <div role="alert" style={styles.message}>
          {error}
        </div>
      )}

      {success && (
        <div role="status" style={styles.success}>
          {success}
        </div>
      )}

      <div style={styles.field}>
        <label style={styles.label}>Select Class *</label>

        <select
          style={styles.input}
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

      {classId && hasStreams && (
        <div style={styles.field}>
          <label style={styles.label}>Select Stream *</label>

          <select
            style={styles.input}
            value={streamId}
            onChange={(e) => {
              setStreamId(e.target.value);
              setSectionId("");
              setSubjects([]);
              setSelectedSubjectIds([]);
              setSuccess("");
            }}
            disabled={loadingOptions || saving}
          >
            <option value="">Select Stream</option>

            {streams.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {classId && (
        <div style={styles.field}>
          <label style={styles.label}>Select Section *</label>

          <select
            style={styles.input}
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            disabled={
              loadingOptions ||
              saving ||
              (hasStreams && !streamId)
            }
          >
            <option value="">
              {loadingOptions ? "Loading Sections..." : "Select Section"}
            </option>

            {sections.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {loadingSubjects && (
        <p>Loading Subjects...</p>
      )}

      {!loadingSubjects && subjects.length > 0 && (
        <>
          <div style={styles.summary}>
            <strong>Available Subjects:</strong> {subjects.length}
            <br />
            <strong>Selected Subjects:</strong>{" "}
            {selectedSubjectIds.length}
          </div>

          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <button
              type="button"
              style={{ ...styles.button, flex: 1 }}
              onClick={handleSelectAll}
              disabled={saving}
            >
              Select All
            </button>

            <button
              type="button"
              style={{ ...styles.button, flex: 1 }}
              onClick={handleClearAll}
              disabled={saving}
            >
              Clear All
            </button>
          </div>

          <h3>Choose Subjects</h3>

          {subjects.map((subject) => (
            <label
              key={subject._id}
              style={styles.subject}
            >
              <input
                type="checkbox"
                checked={selectedSubjectIds.includes(subject._id)}
                onChange={(e) =>
                  handleSubjectChange(
                    subject._id,
                    e.target.checked
                  )
                }
                disabled={saving}
                style={{
                  width: "19px",
                  height: "19px",
                  flexShrink: 0
                }}
              />

              <span>
                <span style={styles.subjectName}>
                  {subject.name}
                </span>

                <span style={styles.subjectCode}>
                  Subject Code: {subject.subjectCode}
                </span>
              </span>
            </label>
          ))}

          <button
            type="button"
            style={{
              ...styles.saveButton,
              marginTop: "12px",
              opacity: saving ? 0.7 : 1
            }}
            onClick={handleSave}
            disabled={saving || loadingSubjects}
          >
            {saving ? "Saving..." : "Save Section Subjects"}
          </button>
        </>
      )}

      {!loadingSubjects &&
        classId &&
        sectionId &&
        subjects.length === 0 &&
        !error && (
          <div style={styles.summary}>
            इस Class और Stream के लिए Global Subject Master में
            कोई Active Subject उपलब्ध नहीं है।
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

export default ManageSectionSubjects;
