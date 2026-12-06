
import { useEffect, useState } from "react";
import api from "../services/api";

function StudentDashboard({
  student,
  onLogout,
  onOpenChapter
}) {
  const [className, setClassName] = useState("Loading...");
  const [classError, setClassError] = useState("");

  const [selectedSubject, setSelectedSubject] = useState(null);

  const [chapters, setChapters] = useState([]);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [chapterError, setChapterError] = useState("");

  const classId = student?.classId?._id || student?.classId;

  // Subjects assigned by School Admin during student admission
  const subjects = Array.isArray(student?.selectedSubjects)
    ? student.selectedSubjects
    : [];

  // Fetch Class
  useEffect(() => {
    let active = true;

    const fetchClass = async () => {
      try {
        const response = await api.get("/classes");
        const classes = response.data?.data || [];

        const studentClass = classes.find(
          (item) => String(item._id) === String(classId)
        );

        if (!active) return;

        if (studentClass) {
          setClassName(
            studentClass.name ||
            `Class ${studentClass.classNumber}`
          );
        } else {
          setClassName("Not Assigned");
        }
      } catch (error) {
        console.error("Class Fetch Error:", error);

        if (!active) return;

        setClassName("Unavailable");
        setClassError(
          "Class information could not be loaded."
        );
      }
    };

    if (classId) {
      fetchClass();
    } else {
      setClassName("Not Assigned");
    }

    return () => {
      active = false;
    };
  }, [classId]);

  // Fetch Chapters when Subject is selected
  useEffect(() => {
    let active = true;

    if (!selectedSubject?._id) {
      setChapters([]);
      return;
    }

    const fetchChapters = async () => {
      try {
        setChapterLoading(true);
        setChapterError("");
        setChapters([]);

        const response = await api.get(
          `/chapters/subject/${selectedSubject._id}`
        );

        if (!active) return;

        setChapters(response.data?.data || []);
      } catch (error) {
        console.error("Chapter Fetch Error:", error);

        if (!active) return;

        setChapterError(
          error.response?.data?.message ||
          "Chapters load नहीं हो सके।"
        );
      } finally {
        if (active) {
          setChapterLoading(false);
        }
      }
    };

    fetchChapters();

    return () => {
      active = false;
    };
  }, [selectedSubject]);

  const handleSubjectSelect = (subject) => {
    setSelectedSubject(subject);
  };

  const handleBackToSubjects = () => {
    setSelectedSubject(null);
    setChapters([]);
    setChapterError("");
  };

  const styles = {
    container: {
      maxWidth: "650px",
      width: "100%",
      margin: "20px auto",
      padding: "15px",
      boxSizing: "border-box",
      fontFamily: "Arial, sans-serif",
      color: "#12345a"
    },
    header: {
      padding: "20px",
      borderRadius: "14px",
      background: "linear-gradient(120deg, #12345a, #087e8b)",
      color: "#ffffff",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "12px",
      flexWrap: "wrap"
    },
    logout: {
      padding: "10px 16px",
      border: "none",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "bold",
      cursor: "pointer"
    },
    card: {
      marginTop: "16px",
      padding: "16px",
      border: "1px solid #dbe3ed",
      borderRadius: "12px",
      background: "#ffffff"
    },
    subjectButton: {
      width: "100%",
      padding: "16px",
      marginTop: "10px",
      border: "1px solid #dbe3ed",
      borderRadius: "10px",
      background: "#ffffff",
      color: "#12345a",
      textAlign: "left",
      fontSize: "15px",
      fontWeight: "bold",
      cursor: "pointer"
    },
    chapterButton: {
      width: "100%",
      padding: "14px",
      marginTop: "10px",
      border: "1px solid #dbe3ed",
      borderRadius: "10px",
      background: "#ffffff",
      color: "#12345a",
      textAlign: "left",
      cursor: "pointer"
    },
    backButton: {
      width: "100%",
      padding: "12px",
      border: "1px solid #cbd5e1",
      borderRadius: "9px",
      background: "#ffffff",
      color: "#12345a",
      fontWeight: "bold",
      cursor: "pointer"
    },
    message: {
      padding: "14px",
      marginTop: "12px",
      borderRadius: "9px",
      background: "#f1f5f9",
      color: "#475569",
      textAlign: "center"
    }
  };

  return (
    <main style={styles.container}>

      {/* Dashboard Header */}
      <header style={styles.header}>
        <div>
          <h2 style={{ margin: "0 0 8px" }}>
            EduPortal Student Dashboard
          </h2>

          <p style={{ margin: 0 }}>
            Welcome, {student?.name || "Student"}
          </p>
        </div>

        <button
          style={styles.logout}
          onClick={onLogout}
        >
          Logout
        </button>
      </header>

      {/* Student Profile */}
      <section style={styles.card}>
        <h3>Student Profile</h3>

        <p>
          <strong>Name:</strong> {student?.name || "N/A"}
        </p>

        <p>
          <strong>Admission Number:</strong>{" "}
          {student?.admissionNumber || "N/A"}
        </p>

        <p>
          <strong>Mobile:</strong> {student?.mobile || "N/A"}
        </p>

        <p>
          <strong>Class:</strong> {className}
        </p>

        <p>
          <strong>Assigned Subjects:</strong> {subjects.length}
        </p>
      </section>

      {classError && (
        <p style={{ color: "#dc2626" }}>
          {classError}
        </p>
      )}

      {/* My Learning */}
      <section style={styles.card}>
        <h3>My Learning</h3>

        <p>
          यहाँ आप अपने आवंटित Subjects, Chapters
          और Quizzes का अध्ययन कर सकते हैं।
        </p>
      </section>

      {/* My Subjects */}
      {!selectedSubject && (
        <section style={styles.card}>
          <h3>My Subjects</h3>

          {subjects.length === 0 ? (
            <div style={styles.message}>
              अभी तक आपको कोई Subject आवंटित नहीं किया गया है।
              कृपया School Admin से संपर्क करें।
            </div>
          ) : (
            <>
              <p>
                आपके लिए {subjects.length} Subjects आवंटित हैं।
              </p>

              {subjects.map((subject) => (
                <button
                  key={subject._id}
                  type="button"
                  style={styles.subjectButton}
                  onClick={() => handleSubjectSelect(subject)}
                >
                  {subject.name} ({subject.key || "Subject"}) →
                </button>
              ))}
            </>
          )}
        </section>
      )}

      {/* Selected Subject and Chapters */}
      {selectedSubject && (
        <section style={styles.card}>

          <button
            type="button"
            style={styles.backButton}
            onClick={handleBackToSubjects}
          >
            ← Back to Subjects
          </button>

          <h3>{selectedSubject.name}</h3>

          <h4>Chapters</h4>

          {chapterLoading && (
            <p>Loading Chapters...</p>
          )}

          {chapterError && (
            <p style={{ color: "#dc2626" }}>
              {chapterError}
            </p>
          )}

          {!chapterLoading &&
            !chapterError &&
            chapters.length === 0 && (
              <div style={styles.message}>
                इस Subject में अभी कोई Chapter उपलब्ध नहीं है।
              </div>
            )}

          {chapters.map((chapter) => (
            <button
              key={chapter._id}
              type="button"
              style={styles.chapterButton}
              onClick={() => onOpenChapter(chapter)}
            >
              <strong>
                Chapter {chapter.chapterNumber}
              </strong>

              <p style={{ marginBottom: 0 }}>
                {chapter.title}
              </p>
            </button>
          ))}

        </section>
      )}

    </main>
  );
}

export default StudentDashboard;
