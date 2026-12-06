
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

function ViewStudents({ onBack, onHome, onUpdate, onAssignSubjects }) {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [streams, setStreams] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [streamId, setStreamId] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const styles = {
    container: {
      maxWidth: "650px",
      width: "100%",
      margin: "12px auto",
      padding: "14px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    heading: {
      textAlign: "center",
      fontSize: "23px",
      margin: "18px 0"
    },
    button: {
      minHeight: "42px",
      padding: "9px 12px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "600",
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
      marginBottom: "12px"
    },
    label: {
      display: "block",
      marginBottom: "6px",
      fontSize: "13px",
      fontWeight: "600"
    },
    student: {
      padding: "13px",
      marginTop: "10px",
      border: "1px solid #dbe3ed",
      borderRadius: "9px",
      background: "#ffffff"
    },
    status: {
      display: "inline-block",
      padding: "4px 9px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "bold"
    },
    error: {
      padding: "11px",
      marginBottom: "12px",
      borderRadius: "8px",
      background: "#fee2e2",
      color: "#991b1b",
      fontSize: "14px"
    },
    navigation: {
      display: "flex",
      gap: "8px",
      marginTop: "18px"
    },
    summary: {
      margin: "12px 0",
      padding: "10px",
      background: "#f1f5f9",
      borderRadius: "8px",
      fontSize: "14px"
    },
    updateButton: {
      width: "100%",
      minHeight: "42px",
      marginTop: "10px",
      padding: "9px 12px",
      border: "none",
      borderRadius: "8px",
      background: "#12345a",
      color: "#ffffff",
      fontWeight: "600",
      cursor: "pointer"
    }
  };

  // Load classes
  useEffect(() => {
    let active = true;

    const loadClasses = async () => {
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
      }
    };

    loadClasses();

    return () => {
      active = false;
    };
  }, []);

  // Load sections and streams for selected class
  useEffect(() => {
    let active = true;

    const loadOptions = async () => {
      setSections([]);
      setStreams([]);
      setSectionId("");
      setStreamId("");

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

    loadOptions();

    return () => {
      active = false;
    };
  }, [classId, classes]);

  // Fetch students with database pagination
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page,
        limit: 20,
        status
      };

      if (search.trim()) params.search = search.trim();
      if (classId) params.classId = classId;
      if (sectionId) params.sectionId = sectionId;
      if (streamId) params.streamId = streamId;

      const response = await api.get("/students", { params });

      setStudents(response.data?.data || []);

      setPagination(
        response.data?.pagination || {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 0
        }
      );
    } catch (err) {
      setStudents([]);
      setError(
        err.response?.data?.message ||
        "Student list load नहीं हो सकी।"
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    status,
    search,
    classId,
    sectionId,
    streamId
  ]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setClassId("");
    setSectionId("");
    setStreamId("");
    setPage(1);
  };

  const selectedClass = classes.find(
    (item) => item._id === classId
  );

  const hasStreams = Boolean(selectedClass?.hasStreams);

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
        View Students
      </h2>

      {error && (
        <div role="alert" style={styles.error}>
          {error}
        </div>
      )}

      <form onSubmit={handleSearch}>
        <div style={styles.field}>
          <label style={styles.label}>
            Search Student
          </label>

          <input
            style={styles.input}
            type="search"
            placeholder="Name या Admission Number"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            maxLength={100}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>
            Student Status
          </label>

          <select
            style={styles.input}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Students</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>
            Class
          </label>

          <select
            style={styles.input}
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Classes</option>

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
                Section
              </label>

              <select
                style={styles.input}
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Sections</option>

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
                  Stream
                </label>

                <select
                  style={styles.input}
                  value={streamId}
                  onChange={(e) => {
                    setStreamId(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Streams</option>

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

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="submit"
            style={{
              ...styles.button,
              flex: 1,
              background: "#12345a",
              color: "#ffffff"
            }}
          >
            Search
          </button>

          <button
            type="button"
            style={{ ...styles.button, flex: 1 }}
            onClick={resetFilters}
          >
            Reset Filters
          </button>
        </div>
      </form>

      <div style={styles.summary}>
        Total Students: <strong>{pagination.total}</strong>
        <br />
        Page: <strong>{pagination.page}</strong> /{" "}
        <strong>{pagination.totalPages}</strong>
      </div>

      {loading ? (
        <p style={{ textAlign: "center" }}>
          Loading Students...
        </p>
      ) : students.length === 0 ? (
        <p style={{ textAlign: "center", color: "#64748b" }}>
          कोई विद्यार्थी नहीं मिला।
        </p>
      ) : (
        students.map((student) => (
          <article
            key={`${student.recordType}-${student._id}`}
            style={styles.student}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "8px",
                alignItems: "center"
              }}
            >
              <strong>{student.name}</strong>

              <span
                style={{
                  ...styles.status,
                  background:
                    student.recordType === "registered"
                      ? "#dcfce7"
                      : "#fef3c7",
                  color:
                    student.recordType === "registered"
                      ? "#166534"
                      : "#92400e"
                }}
              >
                {student.registrationStatus}
              </span>
            </div>

            <p>
              Admission No: {student.admissionNumber}
            </p>

            <p>
              Class: {student.classId?.name || "N/A"}
            </p>

            <p>
              Section: {student.sectionId?.name || "N/A"}
            </p>

            {student.streamId?.name && (
              <p>
                Stream: {student.streamId.name}
              </p>
            )}

            {student.mobile && (
              <p>
                Mobile: {student.mobile}
              </p>
            )}

            <p>
              Status: {student.isActive ? "Active" : "Inactive"}
            </p>

            <button
              type="button"
              style={styles.updateButton}
              onClick={() => onUpdate?.(student)}
              disabled={!onUpdate}
            >
              Update Student
            </button>
            <button
  type="button"
  style={{
    ...styles.updateButton,
    background: "#0f766e"
  }}
  onClick={() => onAssignSubjects?.(student)}
>
  Assign Subjects
</button>
          </article>
        ))
      )}

      <div style={styles.navigation}>
        <button
          type="button"
          style={{ ...styles.button, flex: 1 }}
          disabled={loading || page <= 1}
          onClick={() => setPage((current) => current - 1)}
        >
          ← Previous
        </button>

        <button
          type="button"
          style={{ ...styles.button, flex: 1 }}
          disabled={
            loading ||
            !pagination.totalPages ||
            page >= pagination.totalPages
          }
          onClick={() => setPage((current) => current + 1)}
        >
          Next →
        </button>
      </div>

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

export default ViewStudents;
