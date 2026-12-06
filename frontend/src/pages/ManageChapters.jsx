
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "https://eduportal-backend-5ju8.onrender.com/api";

const getErrorMessage = (error) =>
  error.response?.data?.message || "Request सफल नहीं हुआ।";

const initialForm = {
  state: "Jharkhand",
  board: "JAC",
  academicSession: "2026-27",
  classNumber: "9",
  stream: "",
  subjectKey: "",
  subjectName: "",
  title: "",
  chapterNumber: "",
  book: "",
  description: "",
  isActive: true
};

function ManageChapters({ onBack, onHome }) {
  const [chapters, setChapters] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [filterClass, setFilterClass] = useState("9");
  const [filterStream, setFilterStream] = useState("");
  const [filterSubject, setFilterSubject] = useState("");

  const [loading, setLoading] = useState(false);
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

  const isSeniorClass = Number(form.classNumber) >= 11;
  const isSeniorFilter = Number(filterClass) >= 11;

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
      minHeight: "44px",
      padding: "10px",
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
      minHeight: "75px",
      padding: "10px",
      boxSizing: "border-box",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      fontSize: "15px"
    },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "7px",
      fontSize: "14px"
    },
    field: {
      marginBottom: "15px"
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

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  // Load Chapters
  const fetchChapters = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        state: "Jharkhand",
        board: "JAC",
        academicSession: "2026-27",
        classNumber: filterClass
      };

      if (isSeniorFilter && filterStream) {
        params.stream = filterStream;
      }

      if (filterSubject.trim()) {
        params.subjectKey = filterSubject.trim().toUpperCase();
      }

      const response = await api.get("/super-admin/chapters", {
        params
      });

      setChapters(response.data?.data || []);
    } catch (err) {
      setChapters([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChapters();
  }, [filterClass, filterStream]);

  // Create / Update Chapter
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.subjectKey.trim() ||
      !form.subjectName.trim() ||
      !form.title.trim() ||
      !form.chapterNumber
    ) {
      setError("Subject Key, Subject Name, Chapter Title और Chapter Number जरूरी हैं।");
      return;
    }

    if (
      isSeniorClass &&
      !["Arts", "Science", "Commerce"].includes(form.stream)
    ) {
      setError("Class 11 और 12 के लिए Stream चुनें।");
      return;
    }

    const chapterNumber = Number(form.chapterNumber);

    if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
      setError("Chapter Number कम से कम 1 होना चाहिए।");
      return;
    }

    const payload = {
      ...form,
      classNumber: Number(form.classNumber),
      chapterNumber,
      stream: isSeniorClass ? form.stream : null,
      subjectKey: form.subjectKey.trim().toUpperCase(),
      subjectName: form.subjectName.trim(),
      title: form.title.trim(),
      book: form.book.trim() || null,
      description: form.description.trim()
    };

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await api.put(
          `/super-admin/chapters/${editingId}`,
          payload
        );

        setSuccess(
          response.data?.message || "Chapter Update हो गया।"
        );
      } else {
        const response = await api.post(
          "/super-admin/chapters",
          payload
        );

        setSuccess(
          response.data?.message || "Chapter बनाया गया।"
        );
      }

      resetForm();
      await fetchChapters();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Chapter
  const handleEdit = (item) => {
    setEditingId(item._id);

    setForm({
      state: item.state || "Jharkhand",
      board: item.board || "JAC",
      academicSession: item.academicSession || "2026-27",
      classNumber: String(item.classNumber),
      stream: item.stream || "",
      subjectKey: item.subjectKey || "",
      subjectName: item.subjectName || "",
      title: item.title || "",
      chapterNumber: String(item.chapterNumber),
      book: item.book || "",
      description: item.description || "",
      isActive: item.isActive
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Activate / Deactivate
  const handleStatus = async (item) => {
    const nextStatus = !item.isActive;

    if (!window.confirm(
      `${item.title} को ${nextStatus ? "Activate" : "Deactivate"} करना चाहते हैं?`
    )) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/super-admin/chapters/${item._id}/status`,
        { isActive: nextStatus }
      );

      setSuccess(response.data?.message || "Status Update हो गया।");
      await fetchChapters();

    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Delete Chapter
  const handleDelete = async (item) => {
    if (!window.confirm(
      `क्या आप "${item.title}" Chapter को हमेशा के लिए Delete करना चाहते हैं?`
    )) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await api.delete(
        `/super-admin/chapters/${item._id}`
      );

      setSuccess(response.data?.message || "Chapter Delete हो गया।");
      await fetchChapters();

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

      <h2 style={styles.heading}>Manage JAC Chapters</h2>

      <p style={{ textAlign: "center", color: "#64748b" }}>
        Jharkhand | JAC | Academic Session 2026-27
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

      {/* Chapter Form */}
      <section style={styles.item}>
        <h3>{editingId ? "Update Chapter" : "Add New Chapter"}</h3>

        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>State</label>
            <input
              style={styles.input}
              value={form.state}
              onChange={(e) => updateField("state", e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Board</label>
            <input
              style={styles.input}
              value={form.board}
              onChange={(e) => updateField("board", e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Academic Session</label>
            <input
              style={styles.input}
              value={form.academicSession}
              onChange={(e) => updateField("academicSession", e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Class *</label>
            <select
              style={styles.input}
              value={form.classNumber}
              onChange={(e) => {
                const value = e.target.value;

                updateField("classNumber", value);
                updateField("stream", "");
              }}
              disabled={submitting}
            >
              {[9, 10, 11, 12].map((number) => (
                <option key={number} value={number}>
                  Class {number}
                </option>
              ))}
            </select>
          </div>

          {isSeniorClass && (
            <div style={styles.field}>
              <label style={styles.label}>Stream *</label>
              <select
                style={styles.input}
                value={form.stream}
                onChange={(e) => updateField("stream", e.target.value)}
                required
                disabled={submitting}
              >
                <option value="">Select Stream</option>
                <option value="Arts">Arts</option>
                <option value="Science">Science</option>
                <option value="Commerce">Commerce</option>
              </select>
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Subject Key *</label>
            <input
              style={styles.input}
              value={form.subjectKey}
              onChange={(e) => updateField("subjectKey", e.target.value)}
              placeholder="Example: MAT"
              maxLength={30}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Subject Name *</label>
            <input
              style={styles.input}
              value={form.subjectName}
              onChange={(e) => updateField("subjectName", e.target.value)}
              placeholder="Example: Mathematics"
              maxLength={100}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Chapter Number *</label>
            <input
              style={styles.input}
              type="number"
              min="1"
              step="1"
              value={form.chapterNumber}
              onChange={(e) => updateField("chapterNumber", e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Chapter Title *</label>
            <input
              style={styles.input}
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="Enter Chapter Title"
              maxLength={200}
              required
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Book Name</label>
            <input
              style={styles.input}
              value={form.book}
              onChange={(e) => updateField("book", e.target.value)}
              placeholder="Enter Book Name"
              maxLength={150}
              disabled={submitting}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Description</label>
            <textarea
              style={styles.textarea}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Chapter Description"
              maxLength={1000}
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
                ? "Update Chapter"
                : "Create Chapter"}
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

      {/* Chapter Filters */}
      <section style={{ ...styles.item, marginTop: "22px" }}>
        <h3>Find Chapters</h3>

        <div style={styles.field}>
          <label style={styles.label}>Filter Class</label>
          <select
            style={styles.input}
            value={filterClass}
            onChange={(e) => {
              setFilterClass(e.target.value);
              setFilterStream("");
              setFilterSubject("");
            }}
          >
            {[9, 10, 11, 12].map((number) => (
              <option key={number} value={number}>
                Class {number}
              </option>
            ))}
          </select>
        </div>

        {isSeniorFilter && (
          <div style={styles.field}>
            <label style={styles.label}>Filter Stream</label>
            <select
              style={styles.input}
              value={filterStream}
              onChange={(e) => setFilterStream(e.target.value)}
            >
              <option value="">All Streams</option>
              <option value="Arts">Arts</option>
              <option value="Science">Science</option>
              <option value="Commerce">Commerce</option>
            </select>
          </div>
        )}

        <div style={styles.field}>
          <label style={styles.label}>Subject Key Filter (Optional)</label>
          <input
            style={styles.input}
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            placeholder="Example: MAT"
          />
        </div>

        <button
          type="button"
          style={styles.primary}
          onClick={fetchChapters}
          disabled={loading}
        >
          {loading ? "Loading..." : "Search Chapters"}
        </button>
      </section>

      {/* Chapter List */}
      <section style={{ marginTop: "22px" }}>
        <h3>Chapter List ({chapters.length})</h3>

        {loading && <p>Loading Chapters...</p>}

        {!loading && chapters.length === 0 && (
          <p>No Chapters found for this selection.</p>
        )}

        {!loading && chapters.map((item) => (
          <article key={item._id} style={styles.item}>
            <strong>
              {item.chapterNumber}. {item.title}
            </strong>

            <p>
              Class {item.classNumber}
              {item.stream ? ` - ${item.stream}` : ""}
            </p>

            <p>
              Subject: {item.subjectName} ({item.subjectKey})
            </p>

            {item.book && <p>Book: {item.book}</p>}

            {item.description && <p>{item.description}</p>}

            <p>
              Session: {item.academicSession}
            </p>

            <p>
              Status: {item.isActive ? "Active" : "Inactive"}
            </p>

            <button
              type="button"
              style={styles.button}
              onClick={() => handleEdit(item)}
              disabled={submitting}
            >
              Update Chapter
            </button>

            <button
              type="button"
              style={styles.button}
              onClick={() => handleStatus(item)}
              disabled={submitting}
            >
              {item.isActive ? "Deactivate" : "Activate"}
            </button>

            <button
              type="button"
              style={{
                ...styles.button,
                color: "#b91c1c"
              }}
              onClick={() => handleDelete(item)}
              disabled={submitting}
            >
              Delete Chapter
            </button>
          </article>
        ))}
      </section>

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

export default ManageChapters;
