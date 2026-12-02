
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

function ManageSections({ onBack, onHome }) {
  const [schools, setSchools] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);

  const [schoolId, setSchoolId] = useState("");
  const [classId, setClassId] = useState("");
  const [name, setName] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [loadingSchools, setLoadingSchools] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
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

  // Load Classes of selected School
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
      setClasses(records);

      const activeClasses = records.filter(
        (item) => item.isActive
      );

      if (activeClasses.length > 0) {
        setClassId(activeClasses[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingClasses(false);
    }
  };

  // Load Sections of selected School and Class
  const fetchSections = async (selectedSchoolId, selectedClassId) => {
    if (!selectedSchoolId || !selectedClassId) {
      setSections([]);
      return;
    }

    setLoadingSections(true);

    try {
      const response = await api.get(
        `/super-admin/schools/${selectedSchoolId}/sections`,
        {
          params: { classId: selectedClassId }
        }
      );

      setSections(response.data?.data || []);
    } catch (err) {
      setSections([]);
      setError(getErrorMessage(err));
    } finally {
      setLoadingSections(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  useEffect(() => {
    resetForm();
    setSections([]);
    fetchClasses(schoolId);
  }, [schoolId]);

  useEffect(() => {
    resetForm();
    fetchSections(schoolId, classId);
  }, [schoolId, classId]);

  // Create or Update Section
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const normalizedName = name.trim().toUpperCase();

    if (!schoolId || !classId || !normalizedName) {
      setError("School, Class और Section Name अनिवार्य हैं।");
      return;
    }

    if (!/^[A-Z0-9]{1,10}$/.test(normalizedName)) {
      setError("Section Name में केवल A-Z और 0-9 लिखें।");
      return;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await api.put(
          `/super-admin/sections/${editingId}`,
          {
            schoolId,
            name: normalizedName
          }
        );

        setSuccess(
          response.data?.message || "Section Update हो गया।"
        );
      } else {
        const response = await api.post(
          "/super-admin/sections",
          {
            schoolId,
            classId,
            name: normalizedName
          }
        );

        setSuccess(
          response.data?.message || "Section बनाया गया।"
        );
      }

      resetForm();
      await fetchSections(schoolId, classId);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Section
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

  // Activate / Deactivate Section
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
        `/super-admin/sections/${item._id}/status`,
        {
          schoolId,
          isActive: nextStatus
        }
      );

      setSuccess(
        response.data?.message || "Section Status Update हो गया।"
      );

      await fetchSections(schoolId, classId);

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const activeClasses = classes.filter(
    (item) => item.isActive
  );

  return (
    <main style={styles.container}>
      <button
        type="button"
        style={styles.button}
        onClick={onBack}
      >
        ← Back
      </button>

      <h2 style={styles.heading}>Manage Sections</h2>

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

              {activeClasses.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>

            {!loadingClasses && activeClasses.length === 0 && (
              <p>No Active Classes available.</p>
            )}
          </div>

          {classId && (
            <>
              {/* Create / Update Form */}
              <section style={styles.item}>
                <h3>
                  {editingId ? "Update Section" : "Create New Section"}
                </h3>

                <form onSubmit={handleSubmit}>
                  <div style={styles.field}>
                    <label style={styles.label}>Section Name *</label>

                    <input
                      style={styles.input}
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value.toUpperCase())}
                      placeholder="Example: A"
                      minLength={1}
                      maxLength={10}
                      required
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
                        ? "Update Section"
                        : "Create Section"}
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

              {/* Section List */}
              <section style={{ marginTop: "24px" }}>
                <h3>Class Sections</h3>

                {loadingSections && <p>Loading Sections...</p>}

                {!loadingSections && sections.length === 0 && (
                  <p>No Sections found for this Class.</p>
                )}

                {!loadingSections && sections.map((item) => (
                  <article key={item._id} style={styles.item}>
                    <strong>Section {item.name}</strong>

                    <p>
                      Status: {item.isActive ? "Active" : "Inactive"}
                    </p>

                    <button
                      type="button"
                      style={styles.button}
                      onClick={() => handleEdit(item)}
                      disabled={!item.isActive || submitting}
                    >
                      Update Section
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

export default ManageSections;
