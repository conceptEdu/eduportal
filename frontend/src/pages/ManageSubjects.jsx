
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

function ManageSubjects({ onBack, onHome }) {
  const [schools, setSchools] = useState([]);
  const [classes, setClasses] = useState([]);
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [schoolId, setSchoolId] = useState("");
  const [classId, setClassId] = useState("");
  const [streamId, setStreamId] = useState("");

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [icon, setIcon] = useState("");
  const [description, setDescription] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [loadingSchools, setLoadingSchools] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingStreams, setLoadingStreams] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = sessionStorage.getItem("superadmin_token");

  const api = axios.create({
    baseURL: API_URL,
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const selectedClass = classes.find(
    (item) => item._id === classId
  );

  const requiresStream = selectedClass?.hasStreams === true;

  const styles = {
    container: {
      maxWidth: "520px",
      width: "100%",
      margin: "15px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#1e293b"
    },
    heading: {
      textAlign: "center",
      fontSize: "23px",
      color: "#12345a"
    },
    button: {
      width: "100%",
      minHeight: "46px",
      padding: "11px",
      marginTop: "9px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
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
    textarea: {
      width: "100%",
      minHeight: "80px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      fontSize: "15px",
      resize: "vertical"
    },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "7px",
      fontSize: "14px"
    },
    field: {
      marginBottom: "16px"
    },
    primary: {
      width: "100%",
      minHeight: "48px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: "15px",
      cursor: "pointer"
    },
    item: {
      padding: "13px",
      marginTop: "12px",
      border: "1px solid #dbe3ed",
      borderRadius: "9px",
      background: "#ffffff"
    },
    message: {
      padding: "11px",
      margin: "12px 0",
      borderRadius: "8px",
      fontSize: "14px"
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setKey("");
    setIcon("");
    setDescription("");
  };

  // Load Schools
  const fetchSchools = async () => {
    setLoadingSchools(true);
    setError("");

    try {
      const response = await api.get("/super-admin/schools");

      const records = response.data?.data || [];
      setSchools(records);

      if (records.length > 0) {
        setSchoolId((current) =>
          records.some((school) => school._id === current)
            ? current
            : records[0]._id
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingSchools(false);
    }
  };

  // Load Active Classes
  const fetchClasses = async (selectedSchoolId) => {
    if (!selectedSchoolId) {
      setClasses([]);
      setClassId("");
      return;
    }

    setLoadingClasses(true);
    setClasses([]);
    setClassId("");
    setStreamId("");
    setStreams([]);
    setSubjects([]);

    try {
      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/classes`
      );

      const records = response.data?.data || [];

      const activeClasses = records.filter(
        (item) => item.isActive
      );

      setClasses(activeClasses);

      if (activeClasses.length > 0) {
        setClassId(activeClasses[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingClasses(false);
    }
  };

  // Load Streams for selected Class
  const fetchStreams = async (selectedSchoolId, selectedClassId) => {
    if (!selectedSchoolId || !selectedClassId) {
      setStreams([]);
      setStreamId("");
      return;
    }

    setLoadingStreams(true);
    setStreams([]);
    setStreamId("");

    try {
      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/streams`,
        {
          params: { classId: selectedClassId }
        }
      );

      const records = response.data?.data || [];

      const activeStreams = records.filter(
        (item) => item.isActive
      );

      setStreams(activeStreams);

      if (activeStreams.length > 0) {
        setStreamId(activeStreams[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingStreams(false);
    }
  };

  // Load Subjects
  const fetchSubjects = async (
    selectedSchoolId,
    selectedClassId,
    selectedStreamId
  ) => {
    if (!selectedSchoolId || !selectedClassId) {
      setSubjects([]);
      return;
    }

    const classRecord = classes.find(
      (item) => item._id === selectedClassId
    );

    if (classRecord?.hasStreams && !selectedStreamId) {
      setSubjects([]);
      return;
    }

    setLoadingSubjects(true);

    try {
      const params = {
        classId: selectedClassId
      };

      if (classRecord?.hasStreams) {
        params.streamId = selectedStreamId;
      }

      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/subjects`,
        { params }
      );

      setSubjects(response.data?.data || []);
    } catch (err) {
      setSubjects([]);
      setError(getErrorMessage(err));
    } finally {
      setLoadingSubjects(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  useEffect(() => {
    resetForm();
    setStreams([]);
    setSubjects([]);
    fetchClasses(schoolId);
  }, [schoolId]);

  useEffect(() => {
    resetForm();
    setSubjects([]);

    if (selectedClass?.hasStreams) {
      fetchStreams(schoolId, classId);
    } else {
      setStreams([]);
      setStreamId("");
    }
  }, [schoolId, classId]);

  useEffect(() => {
    resetForm();
    fetchSubjects(schoolId, classId, streamId);
  }, [schoolId, classId, streamId, classes]);

  // Create or Update Subject
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const normalizedName = name.trim();

    if (!schoolId || !classId || !normalizedName) {
      setError("School, Class और Subject Name अनिवार्य हैं।");
      return;
    }

    if (requiresStream && !streamId) {
      setError("इस Class के लिए Stream चुनना अनिवार्य है।");
      return;
    }

    setSubmitting(true);

    const payload = {
      schoolId,
      classId,
      name: normalizedName,
      key: key.trim(),
      icon: icon.trim(),
      description: description.trim()
    };

    if (requiresStream) {
      payload.streamId = streamId;
    }

    try {
      if (editingId) {
        const response = await api.put(
          `/super-admin/subjects/${editingId}`,
          {
            schoolId,
            name: normalizedName,
            key: key.trim(),
            icon: icon.trim(),
            description: description.trim()
          }
        );

        setSuccess(
          response.data?.message || "Subject Update हो गया।"
        );
      } else {
        const response = await api.post(
          "/super-admin/subjects",
          payload
        );

        setSuccess(
          response.data?.message || "Subject बनाया गया।"
        );
      }

      resetForm();

      await fetchSubjects(schoolId, classId, streamId);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Subject
  const handleEdit = (item) => {
    setEditingId(item._id);
    setName(item.name || "");
    setKey(item.key || "");
    setIcon(item.icon || "");
    setDescription(item.description || "");

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Activate / Deactivate Subject
  const handleStatus = async (item) => {
    const nextStatus = !item.isActive;

    const confirmed = window.confirm(
      `${item.name} को ${
        nextStatus ? "Activate" : "Deactivate"
      } करना चाहते हैं?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/super-admin/subjects/${item._id}/status`,
        {
          schoolId,
          isActive: nextStatus
        }
      );

      setSuccess(
        response.data?.message || "Subject Status Update हो गया।"
      );

      await fetchSubjects(schoolId, classId, streamId);

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const selectionReady =
    schoolId &&
    classId &&
    (!requiresStream || streamId);

  return (
    <main style={styles.container}>
      <button
        type="button"
        style={styles.button}
        onClick={onBack}
      >
        ← Back
      </button>

      <h2 style={styles.heading}>Manage Subjects</h2>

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

      {/* School Selection */}
      <div style={styles.field}>
        <label style={styles.label}>Select School *</label>

        <select
          style={styles.input}
          value={schoolId}
          onChange={(e) => setSchoolId(e.target.value)}
          disabled={loadingSchools || submitting}
        >
          <option value="">
            {loadingSchools ? "Loading Schools..." : "Select School"}
          </option>

          {schools.map((school) => (
            <option key={school._id} value={school._id}>
              {school.name}
            </option>
          ))}
        </select>

        {!loadingSchools && schools.length === 0 && (
          <p>No Schools available.</p>
        )}
      </div>

      {/* Class Selection */}
      {schoolId && (
        <div style={styles.field}>
          <label style={styles.label}>Select Class *</label>

          <select
            style={styles.input}
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            disabled={loadingClasses || submitting}
          >
            <option value="">
              {loadingClasses ? "Loading Classes..." : "Select Class"}
            </option>

            {classes.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>

          {!loadingClasses && classes.length === 0 && (
            <p>No Active Classes available.</p>
          )}
        </div>
      )}

      {/* Stream Selection */}
      {selectedClass?.hasStreams && (
        <div style={styles.field}>
          <label style={styles.label}>Select Stream *</label>

          <select
            style={styles.input}
            value={streamId}
            onChange={(e) => setStreamId(e.target.value)}
            disabled={loadingStreams || submitting}
          >
            <option value="">
              {loadingStreams ? "Loading Streams..." : "Select Stream"}
            </option>

            {streams.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>

          {!loadingStreams && streams.length === 0 && (
            <p>No Active Streams available for this Class.</p>
          )}
        </div>
      )}

      {selectionReady && (
        <>
          {/* Create / Update Form */}
          <section style={styles.item}>
            <h3>
              {editingId ? "Update Subject" : "Create New Subject"}
            </h3>

            <form onSubmit={handleSubmit}>
              <div style={styles.field}>
                <label style={styles.label}>Subject Name *</label>

                <input
                  style={styles.input}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Example: Mathematics"
                  maxLength={100}
                  required
                  disabled={submitting}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Subject Key</label>

                <input
                  style={styles.input}
                  type="text"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="Example: MATH"
                  maxLength={30}
                  disabled={submitting}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Subject Icon</label>

                <input
                  style={styles.input}
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  placeholder="Example: 📐"
                  maxLength={20}
                  disabled={submitting}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Description</label>

                <textarea
                  style={styles.textarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Subject का संक्षिप्त विवरण"
                  maxLength={500}
                  disabled={submitting}
                />
              </div>

              <button
                type="submit"
                style={{
                  ...styles.primary,
                  opacity: submitting ? 0.7 : 1
                }}
                disabled={submitting}
              >
                {submitting
                  ? "Please Wait..."
                  : editingId
                    ? "Update Subject"
                    : "Create Subject"}
              </button>

              {editingId && (
                <button
                  type="button"
                  style={styles.button}
                  onClick={resetForm}
                  disabled={submitting}
                >
                  Cancel Update
                </button>
              )}
            </form>
          </section>

          {/* Subject List */}
          <section style={{ marginTop: "24px" }}>
            <h3>
              Class Subjects
              {requiresStream && ` - ${streams.find(
                (item) => item._id === streamId
              )?.name || ""}`}
            </h3>

            {loadingSubjects && <p>Loading Subjects...</p>}

            {!loadingSubjects && subjects.length === 0 && (
              <p>No Subjects found for this selection.</p>
            )}

            {!loadingSubjects && subjects.map((item) => (
              <article key={item._id} style={styles.item}>
                <strong>
                  {item.icon ? `${item.icon} ` : ""}
                  {item.name}
                </strong>

                {item.key && <p>Key: {item.key}</p>}

                {item.description && (
                  <p>{item.description}</p>
                )}

                <p>
                  Status: {item.isActive ? "Active" : "Inactive"}
                </p>

                <button
                  type="button"
                  style={styles.button}
                  onClick={() => handleEdit(item)}
                  disabled={!item.isActive || submitting}
                >
                  Update Subject
                </button>

                <button
                  type="button"
                  style={styles.button}
                  onClick={() => handleStatus(item)}
                  disabled={submitting}
                >
                  {item.isActive ? "Deactivate" : "Activate"}
                </button>
              </article>
            ))}
          </section>
        </>
      )}

      <button
        type="button"
        style={{ ...styles.button, marginTop: "22px" }}
        onClick={onHome}
      >
        Home – Super Admin Dashboard
      </button>
    </main>
  );
}

export default ManageSubjects;
