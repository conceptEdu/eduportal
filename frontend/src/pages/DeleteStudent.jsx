
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

function DeleteStudent({ onBack, onHome }) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0
  });

  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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
    success: {
      padding: "11px",
      marginBottom: "12px",
      borderRadius: "8px",
      background: "#dcfce7",
      color: "#166534",
      fontSize: "14px"
    },
    summary: {
      margin: "12px 0",
      padding: "10px",
      background: "#f1f5f9",
      borderRadius: "8px",
      fontSize: "14px"
    },
    navigation: {
      display: "flex",
      gap: "8px",
      marginTop: "18px"
    },
    actionButton: {
      width: "100%",
      minHeight: "42px",
      marginTop: "10px",
      padding: "9px 12px",
      border: "none",
      borderRadius: "8px",
      color: "#ffffff",
      fontWeight: "600",
      cursor: "pointer"
    }
  };

  // Load students
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page,
        limit: 20,
        status
      };

      if (appliedSearch.trim()) {
        params.search = appliedSearch.trim();
      }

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
  }, [page, status, appliedSearch]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  // Search
  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  // Reset filters
  const resetFilters = () => {
    setSearch("");
    setAppliedSearch("");
    setStatus("all");
    setPage(1);
    setMessage("");
    setError("");
  };

  // Activate / Deactivate
  const handleStatusChange = async (student) => {
    const newStatus = !student.isActive;

    const action = newStatus ? "Reactivate" : "Deactivate";

    const confirmed = window.confirm(
      `${action} this student?\n\n` +
      `Name: ${student.name}\n` +
      `Admission No: ${student.admissionNumber}\n\n` +
      (
        newStatus
          ? "Student will become active again."
          : "Student will become inactive. Record will not be permanently deleted."
      )
    );

    if (!confirmed) return;

    const recordKey = `${student.recordType}-${student._id}`;

    setProcessingId(recordKey);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/students/${student._id}/${student.recordType}/status`,
        {
          isActive: newStatus
        }
      );

      setMessage(
        response.data?.message ||
        `Student ${newStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchStudents();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Student status update नहीं हो सका।"
      );
    } finally {
      setProcessingId("");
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
        Manage Student Status
      </h2>

      <p style={{ fontSize: "13px", color: "#64748b" }}>
        यहाँ विद्यार्थी को Deactivate या Reactivate कर सकते हैं।
        रिकॉर्ड स्थायी रूप से Delete नहीं होगा।
      </p>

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

      <form onSubmit={handleSearch}>
        <div style={styles.field}>
          <label style={styles.label}>
            Search Student
          </label>

          <input
            type="search"
            style={styles.input}
            placeholder="Name या Admission Number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
            <option value="active">Active Students</option>
            <option value="inactive">Inactive Students</option>
          </select>
        </div>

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
            Reset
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
        students.map((student) => {
          const recordKey =
            `${student.recordType}-${student._id}`;

          const isProcessing = processingId === recordKey;

          return (
            <article
              key={recordKey}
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
                    background: student.isActive
                      ? "#dcfce7"
                      : "#fee2e2",
                    color: student.isActive
                      ? "#166534"
                      : "#991b1b"
                  }}
                >
                  {student.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <p>
                Admission No: {student.admissionNumber}
              </p>

              <p>
                Record Type:{" "}
                {student.recordType === "registered"
                  ? "Registered"
                  : "Pending"}
              </p>

              <p>
                Class: {student.classId?.name || "N/A"}
              </p>

              <p>
                Section: {student.sectionId?.name || "N/A"}
              </p>

              {student.mobile && (
                <p>
                  Mobile: {student.mobile}
                </p>
              )}

              <button
                type="button"
                style={{
                  ...styles.actionButton,
                  background: student.isActive
                    ? "#b91c1c"
                    : "#15803d",
                  opacity: isProcessing ? 0.6 : 1
                }}
                disabled={Boolean(processingId)}
                onClick={() => handleStatusChange(student)}
              >
                {isProcessing
                  ? "Processing..."
                  : student.isActive
                    ? "Deactivate Student"
                    : "Reactivate Student"}
              </button>
            </article>
          );
        })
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

export default DeleteStudent;
