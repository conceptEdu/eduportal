
import { useEffect, useState } from "react";
import api from "../services/api";

function UpdateStudent({ student, onBack, onHome, onUpdated }) {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [streams, setStreams] = useState([]);

  const [name, setName] = useState(student?.name || "");
  const [classId, setClassId] = useState(
    student?.classId?._id || ""
  );
  const [sectionId, setSectionId] = useState(
    student?.sectionId?._id || ""
  );
  const [streamId, setStreamId] = useState(
    student?.streamId?._id || ""
  );
  const [mobile, setMobile] = useState(student?.mobile || "");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isRegistered = student?.recordType === "registered";

  const styles = {
    container: {
      maxWidth: "520px",
      width: "100%",
      margin: "12px auto",
      padding: "14px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    heading: {
      textAlign: "center",
      fontSize: "22px",
      margin: "18px 0"
    },
    button: {
      minHeight: "43px",
      padding: "10px 13px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      cursor: "pointer"
    },
    primaryButton: {
      width: "100%",
      minHeight: "46px",
      padding: "11px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontWeight: "600",
      fontSize: "15px",
      cursor: "pointer"
    },
    input: {
      width: "100%",
      minHeight: "44px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      fontSize: "14px",
      background: "#ffffff"
    },
    field: {
      marginBottom: "14px"
    },
    label: {
      display: "block",
      marginBottom: "6px",
      fontSize: "14px",
      fontWeight: "600"
    },
    error: {
      padding: "11px",
      marginBottom: "12px",
      borderRadius: "8px",
      background: "#fee2e2",
      color: "#991b1b",
      fontSize: "14px"
    },
    success: {
      padding: "11px",
      marginBottom: "12px",
      borderRadius: "8px",
      background: "#dcfce7",
      color: "#166534",
      fontSize: "14px"
    },
    info: {
      padding: "10px",
      marginBottom: "14px",
      borderRadius: "8px",
      background: "#f1f5f9",
      fontSize: "13px"
    }
  };

  // Load classes
  useEffect(() => {
    let active = true;

    const loadClasses = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/classes");

        if (active) {
          setClasses(response.data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Class list load नहीं हो सकी।"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadClasses();

    return () => {
      active = false;
    };
  }, []);

  // Load sections and streams when class changes
  useEffect(() => {
    let active = true;

    const loadClassOptions = async () => {
      setSections([]);
      setStreams([]);

      if (!classId) return;

      try {
        const selectedClass = classes.find(
          (item) => item._id === classId
        );

        const requests = [
          api.get("/sections", {
            params: { classId }
          })
        ];

        if (selectedClass?.hasStreams) {
          requests.push(
            api.get(`/streams/class/${classId}`)
          );
        }

        const responses = await Promise.all(requests);

        if (!active) return;

        setSections(responses[0].data?.data || []);

        if (selectedClass?.hasStreams) {
          setStreams(responses[1].data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Section या Stream load नहीं हो सके।"
          );
        }
      }
    };

    loadClassOptions();

    return () => {
      active = false;
    };
  }, [classId, classes]);

  const selectedClass = classes.find(
    (item) => item._id === classId
  );

  const hasStreams = Boolean(selectedClass?.hasStreams);

  const handleClassChange = (value) => {
    setClassId(value);
    setSectionId("");
    setStreamId("");
    setError("");
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!student?._id || !student?.recordType) {
      setError("Student record की जानकारी उपलब्ध नहीं है।");
      return;
    }

    if (!name.trim() || name.trim().length < 2) {
      setError("Student name कम से कम 2 अक्षर का होना चाहिए।");
      return;
    }

    if (!classId || !sectionId) {
      setError("Class और Section चुनना आवश्यक है।");
      return;
    }

    if (hasStreams && !streamId) {
      setError("इस Class के लिए Stream चुनना आवश्यक है।");
      return;
    }

    if (isRegistered && !/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError("Registered Student का सही 10-digit mobile number डालें।");
      return;
    }

    const payload = {
      name: name.trim(),
      classId,
      sectionId,
      streamId: streamId || null
    };

    if (isRegistered) {
      payload.mobile = mobile.trim();
    }

    setSaving(true);

    try {
      const response = await api.put(
        `/students/${student._id}/${student.recordType}`,
        payload
      );

      setMessage(
        response.data?.message ||
        "Student record successfully updated."
      );

      if (onUpdated) {
        onUpdated();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Student record update नहीं हो सका।"
      );
    } finally {
      setSaving(false);
    }
  };

  if (!student) {
    return (
      <main style={styles.container}>
        <h2 style={styles.heading}>Update Student</h2>

        <div role="alert" style={styles.error}>
          Student record उपलब्ध नहीं है।
        </div>

        <button
          type="button"
          style={styles.button}
          onClick={onBack}
        >
          ← Back
        </button>
      </main>
    );
  }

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
        Update Student
      </h2>

      <div style={styles.info}>
        <strong>Admission Number:</strong>{" "}
        {student.admissionNumber}
        <br />

        <strong>Record Type:</strong>{" "}
        {isRegistered ? "Registered Student" : "Pending Student"}
      </div>

      {error && (
        <div role="alert" style={styles.error}>
          {error}
        </div>
      )}

      {message && (
        <div role="status" style={styles.success}>
          {message}
        </div>
      )}

      {loading ? (
        <p style={{ textAlign: "center" }}>
          Loading Classes...
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>
              Student Name *
            </label>

            <input
              style={styles.input}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Class *
            </label>

            <select
              style={styles.input}
              value={classId}
              onChange={(e) => handleClassChange(e.target.value)}
              required
            >
              <option value="">Select Class</option>

              {classes.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name || `Class ${item.classNumber}`}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Section *
            </label>

            <select
              style={styles.input}
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              required
              disabled={!classId}
            >
              <option value="">Select Section</option>

              {sections.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {hasStreams && (
            <div style={styles.field}>
              <label style={styles.label}>
                Stream *
              </label>

              <select
                style={styles.input}
                value={streamId}
                onChange={(e) => setStreamId(e.target.value)}
                required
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

          {isRegistered && (
            <div style={styles.field}>
              <label style={styles.label}>
                Mobile Number *
              </label>

              <input
                style={styles.input}
                type="tel"
                inputMode="numeric"
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                }}
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                required
              />
            </div>
          )}

          <button
            type="submit"
            style={{
              ...styles.primaryButton,
              opacity: saving ? 0.7 : 1
            }}
            disabled={saving}
          >
            {saving ? "Updating..." : "Save Student Changes"}
          </button>
        </form>
      )}

      <button
        type="button"
        style={{
          ...styles.button,
          width: "100%",
          marginTop: "12px"
        }}
        onClick={onHome}
      >
        Home – Admin Dashboard
      </button>
    </main>
  );
}

export default UpdateStudent;
