
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const STREAM_OPTIONS = ["Arts", "Commerce", "Science"];

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

function ManageStreams({ onBack, onHome }) {
  const [schools, setSchools] = useState([]);
  const [classes, setClasses] = useState([]);
  const [streams, setStreams] = useState([]);

  const [schoolId, setSchoolId] = useState("");
  const [classId, setClassId] = useState("");
  const [name, setName] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [loadingSchools, setLoadingSchools] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingStreams, setLoadingStreams] = useState(false);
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

  // Load Classes having Streams
  const fetchClasses = async (selectedSchoolId) => {
    if (!selectedSchoolId) {
      setClasses([]);
      setClassId("");
      return;
    }

    setLoadingClasses(true);
    setClasses([]);
    setClassId("");

    try {
      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/classes`
      );

      const records = response.data?.data || [];

      const streamClasses = records.filter(
        (item) => item.isActive && item.hasStreams === true
      );

      setClasses(streamClasses);

      if (streamClasses.length > 0) {
        setClassId(streamClasses[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingClasses(false);
    }
  };

  // Load Streams
  const fetchStreams = async (selectedSchoolId, selectedClassId) => {
    if (!selectedSchoolId || !selectedClassId) {
      setStreams([]);
      return;
    }

    setLoadingStreams(true);

    try {
      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/streams`,
        {
          params: { classId: selectedClassId }
        }
      );

      setStreams(response.data?.data || []);
    } catch (err) {
      setStreams([]);
      setError(getErrorMessage(err));
    } finally {
      setLoadingStreams(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  useEffect(() => {
    resetForm();
    setStreams([]);
    fetchClasses(schoolId);
  }, [schoolId]);

  useEffect(() => {
    resetForm();
    fetchStreams(schoolId, classId);
  }, [schoolId, classId]);

  // Create or Update Stream
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!schoolId || !classId || !STREAM_OPTIONS.includes(name)) {
      setError("School, Class और Stream का चयन अनिवार्य है।");
      return;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await api.put(
          `/super-admin/streams/${editingId}`,
          {
            schoolId,
            name
          }
        );

        setSuccess(
          response.data?.message || "Stream Update हो गया।"
        );
      } else {
        const response = await api.post(
          "/super-admin/streams",
          {
            schoolId,
            classId,
            name
          }
        );

        setSuccess(
          response.data?.message || "Stream बनाया गया।"
        );
      }

      resetForm();
      await fetchStreams(schoolId, classId);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Stream
  const handleEdit = (item) => {
    setEditingId(item._id);
    setName(item.name);

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Activate / Deactivate Stream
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
        `/super-admin/streams/${item._id}/status`,
        {
          schoolId,
          isActive: nextStatus
        }
      );

      setSuccess(
        response.data?.message || "Stream Status Update हो गया।"
      );

      await fetchStreams(schoolId, classId);

    } catch (err) {
      setError(getErrorMessage(err));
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

      <h2 style={styles.heading}>Manage Streams</h2>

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
        <>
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
              <p>
                No Active Classes with Streams available.
              </p>
            )}
          </div>

          {classId && (
            <>
              {/* Create / Update Form */}
              <section style={styles.item}>
                <h3>
                  {editingId ? "Update Stream" : "Create New Stream"}
                </h3>

                <form onSubmit={handleSubmit}>
                  <div style={styles.field}>
                    <label style={styles.label}>Stream Name *</label>

                    <select
                      style={styles.input}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={submitting}
                    >
                      <option value="">Select Stream</option>

                      {STREAM_OPTIONS.map((stream) => (
                        <option key={stream} value={stream}>
                          {stream}
                        </option>
                      ))}
                    </select>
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
                        ? "Update Stream"
                        : "Create Stream"}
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

              {/* Stream List */}
              <section style={{ marginTop: "24px" }}>
                <h3>Class Streams</h3>

                {loadingStreams && <p>Loading Streams...</p>}

                {!loadingStreams && streams.length === 0 && (
                  <p>No Streams found for this Class.</p>
                )}

                {!loadingStreams && streams.map((item) => (
                  <article key={item._id} style={styles.item}>
                    <strong>{item.name}</strong>

                    <p>
                      Status: {item.isActive ? "Active" : "Inactive"}
                    </p>

                    <button
                      type="button"
                      style={styles.button}
                      onClick={() => handleEdit(item)}
                      disabled={!item.isActive || submitting}
                    >
                      Update Stream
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

export default ManageStreams;
