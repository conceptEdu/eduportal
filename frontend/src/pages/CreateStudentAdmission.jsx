
import { useEffect, useState } from "react";
import api from "../services/api";

function CreateStudentAdmission({ onBack, onHome }) {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [streams, setStreams] = useState([]);

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [streamId, setStreamId] = useState("");

  const [admissionNumber, setAdmissionNumber] = useState("");
  const [studentName, setStudentName] = useState("");

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const selectedClass = classes.find(
    (item) => item._id === classId
  );

  const hasStreams = Boolean(selectedClass?.hasStreams);

  const styles = {
    container: {
      maxWidth: "480px",
      width: "100%",
      margin: "15px auto",
      padding: "16px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    heading: {
      textAlign: "center",
      margin: "18px 0",
      fontSize: "23px"
    },
    button: {
      width: "100%",
      minHeight: "46px",
      padding: "11px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
      fontSize: "14px",
      cursor: "pointer"
    },
    label: {
      display: "block",
      marginBottom: "7px",
      fontWeight: "600",
      fontSize: "14px"
    },
    input: {
      width: "100%",
      minHeight: "46px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      fontSize: "15px",
      background: "#ffffff"
    },
    field: {
      marginBottom: "17px"
    },
    submit: {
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
      marginBottom: "15px",
      borderRadius: "8px",
      background: "#fee2e2",
      color: "#991b1b",
      fontSize: "14px"
    },
    result: {
      padding: "16px",
      marginTop: "18px",
      border: "1px solid #86efac",
      borderRadius: "10px",
      background: "#f0fdf4",
      color: "#166534"
    },
    pin: {
      padding: "12px",
      margin: "12px 0",
      borderRadius: "8px",
      background: "#ffffff",
      border: "1px dashed #16a34a",
      textAlign: "center",
      fontSize: "27px",
      fontWeight: "bold",
      letterSpacing: "5px"
    }
  };

  useEffect(() => {
    let active = true;

    const fetchClasses = async () => {
      setLoadingClasses(true);
      setError("");

      try {
        const response = await api.get("/classes");

        if (!active) return;

        setClasses(response.data?.data || []);

      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          "Classes load नहीं हो सकीं। कृपया दोबारा प्रयास करें।"
        );

      } finally {
        if (active) setLoadingClasses(false);
      }
    };

    fetchClasses();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!classId) {
      setSections([]);
      setStreams([]);
      return;
    }

    let active = true;

    const fetchClassOptions = async () => {
      setLoadingOptions(true);
      setError("");
      setSectionId("");
      setStreamId("");
      setSections([]);
      setStreams([]);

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
        }

      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          "Section या Stream की जानकारी load नहीं हो सकी।"
        );

      } finally {
        if (active) setLoadingOptions(false);
      }
    };

    fetchClassOptions();

    return () => {
      active = false;
    };
  }, [classId, hasStreams]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess(null);

    if (!admissionNumber.trim() || !studentName.trim()) {
      setError("Admission Number और Student Name भरना अनिवार्य है।");
      return;
    }

    if (!classId || !sectionId) {
      setError("Class और Section चुनना अनिवार्य है।");
      return;
    }

    if (hasStreams && !streamId) {
      setError("इस Class के लिए Stream चुनना अनिवार्य है।");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        admissionNumber: admissionNumber.trim(),
        studentName: studentName.trim(),
        classId,
        sectionId,
        ...(hasStreams ? { streamId } : {})
      };

      const response = await api.post(
        "/auth/create-student-admission",
        payload
      );

      setSuccess(response.data?.data || null);

      setAdmissionNumber("");
      setStudentName("");
      setClassId("");
      setSectionId("");
      setStreamId("");
      setSections([]);
      setStreams([]);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Student Admission नहीं बन पाया। कृपया दोबारा प्रयास करें।"
      );

    } finally {
      setSubmitting(false);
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
        Create Student Admission
      </h2>

      {error && (
        <div role="alert" style={styles.message}>
          {error}
        </div>
      )}

      {success && (
        <div style={styles.result}>
          <h3>Admission Created Successfully</h3>

          <p>
            <strong>Admission Number:</strong>{" "}
            {success.admissionNumber}
          </p>

          <p>
            <strong>Student Name:</strong>{" "}
            {success.studentName}
          </p>

          <p>
            <strong>Class:</strong> {success.class}
          </p>

          <p>
            <strong>Section:</strong> {success.section}
          </p>

          {success.stream && (
            <p>
              <strong>Stream:</strong> {success.stream}
            </p>
          )}

          <p>
            <strong>Registration PIN:</strong>
          </p>

          <div style={styles.pin}>
            {success.registrationPIN}
          </div>

          <p style={{ fontSize: "13px" }}>
            यह PIN विद्यार्थी को सुरक्षित रूप से दें।
            इसे दोबारा प्राप्त करना संभव नहीं होगा।
          </p>

          <p style={{ fontSize: "13px" }}>
            <strong>PIN Expiry:</strong>{" "}
            {success.pinExpiresAt
              ? new Date(success.pinExpiresAt).toLocaleString("en-IN")
              : "Not available"}
          </p>

          <button
            type="button"
            style={styles.button}
            onClick={() => setSuccess(null)}
          >
            Create Another Admission
          </button>
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>
              Admission Number *
            </label>

            <input
              style={styles.input}
              type="text"
              value={admissionNumber}
              onChange={(e) => setAdmissionNumber(e.target.value)}
              placeholder="Enter Admission Number"
              maxLength={50}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Student Name *
            </label>

            <input
              style={styles.input}
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter Student Name"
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
              onChange={(e) => setClassId(e.target.value)}
              required
              disabled={loadingClasses || submitting}
            >
              <option value="">
                {loadingClasses
                  ? "Loading Classes..."
                  : "Select Class"}
              </option>

              {classes.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name || `Class ${item.classNumber}`}
                </option>
              ))}
            </select>
          </div>

          {classId && (
            <>
              <div style={styles.field}>
                <label style={styles.label}>
                  Section *
                </label>

                <select
                  style={styles.input}
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  required
                  disabled={loadingOptions || submitting}
                >
                  <option value="">
                    {loadingOptions
                      ? "Loading Sections..."
                      : "Select Section"}
                  </option>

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
                    disabled={loadingOptions || submitting}
                  >
                    <option value="">
                      Select Stream
                    </option>

                    {streams.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            style={{
              ...styles.submit,
              opacity: submitting ? 0.7 : 1
            }}
            disabled={
              submitting ||
              loadingClasses ||
              loadingOptions
            }
          >
            {submitting
              ? "Creating Admission..."
              : "Create Student Admission"}
          </button>
        </form>
      )}

      <button
        type="button"
        style={{ ...styles.button, marginTop: "12px" }}
        onClick={onHome}
      >
        Home – Admin Dashboard
      </button>
    </main>
  );
}

export default CreateStudentAdmission;
