
import { useState } from "react";
import api from "../services/api";
import "./TeacherDashboard.css";

import TeacherNotesManagement from "./TeacherNotesManagement";
import TeacherQAManagement from "./TeacherQAManagement";
import TeacherMCQManagement from "./TeacherMCQManagement";
import TeacherBulkAdmission from "./TeacherBulkAdmission";
import TeacherVideoManagement from "./TeacherVideoManagement";

function TeacherDashboard({ teacher, onLogout }) {
  const [screen, setScreen] = useState("home");
  const [history, setHistory] = useState([]);

  const [students, setStudents] = useState([]);
  const [studentListType, setStudentListType] = useState("all");
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentError, setStudentError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);

  const modules = [
    { id: "students", title: "All Students" },
    { id: "myClass", title: "My Class Students" },
    { id: "search", title: "Search Students" },
    { id: "admission", title: "Bulk Admission" },
    { id: "videos", title: "Video Management" },
    { id: "notes", title: "Notes Management" },
    { id: "qa", title: "Subjective Q&A" },
    { id: "mcq", title: "MCQ Management" }
  ];

  const isStudentScreen = [
    "students",
    "myClass",
    "search"
  ].includes(screen);

  const screenTitles = {
    students: "All Students",
    myClass: "My Class Students",
    search: "Search Students"
  };

  const openScreen = (nextScreen) => {
    setHistory((previous) => [...previous, screen]);
    setScreen(nextScreen);
  };

  const goHome = () => {
    setScreen("home");
    setHistory([]);
  };

  const fetchStudents = async (
    type,
    pageNumber = 1,
    search = ""
  ) => {
    try {
      setLoadingStudents(true);
      setStudentError("");
      setStudents([]);

      const endpoint =
        type === "all" ? "/students" : "/students/my-class";

      const response = await api.get(endpoint, {
        params: {
          page: pageNumber,
          limit: 5,
          search: search.trim()
        }
      });

      setStudents(response.data.data || []);
      setPage(response.data.pagination?.page || pageNumber);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotalStudents(response.data.pagination?.total || 0);
      setStudentListType(type);
    } catch (error) {
      console.error("Student List Error:", error);

      setStudentError(
        error.response?.data?.message ||
        "विद्यार्थियों की सूची लोड नहीं हो सकी।"
      );
    } finally {
      setLoadingStudents(false);
    }
  };

  const openStudentScreen = async (type, targetScreen) => {
    setHistory((previous) => [...previous, screen]);
    setScreen(targetScreen);
    setSearchText("");
    setPage(1);
    setStudentListType(type);

    await fetchStudents(type, 1, "");
  };

  const handleSearch = () => {
    fetchStudents(studentListType, 1, searchText);
  };

  const clearSearch = () => {
    setSearchText("");
    fetchStudents(studentListType, 1, "");
  };

  const goBack = () => {
    if (isStudentScreen && page > 1) {
      fetchStudents(studentListType, page - 1, searchText);
      return;
    }

    if (history.length > 0) {
      const previousScreen = history[history.length - 1];
      setScreen(previousScreen);
      setHistory((previous) => previous.slice(0, -1));
    } else {
      goHome();
    }
  };

  const goNext = () => {
    if (isStudentScreen) {
      if (page < totalPages) {
        fetchStudents(studentListType, page + 1, searchText);
      }
      return;
    }

    const currentIndex = modules.findIndex(
      (item) => item.id === screen
    );

    const nextModule = modules[currentIndex + 1];

    if (nextModule) {
      openScreen(nextModule.id);
    }
  };

  const getStudentName = (student) =>
    student.studentName || student.name || "नाम उपलब्ध नहीं";

  const getClassName = (student) =>
    student.classId?.name ||
    student.classId?.classNumber ||
    "—";

  const getSectionName = (student) =>
    student.sectionId?.name || "—";

  const getStreamName = (student) =>
    student.streamId?.name || "—";

  const renderStudentCard = (student) => (
    <div className="student-list-card" key={student._id}>
      <h4>{getStudentName(student)}</h4>

      <p>
        <strong>Admission No.:</strong>{" "}
        {student.admissionNumber || "—"}
      </p>

      <p>
        <strong>Class:</strong> {getClassName(student)}
      </p>

      <p>
        <strong>Section:</strong> {getSectionName(student)}
      </p>

      <p>
        <strong>Stream:</strong> {getStreamName(student)}
      </p>

      <p>
        <strong>Mobile:</strong> {student.mobile || "—"}
      </p>

      <span
        className={`student-status ${
          student.registrationStatus === "Pending"
            ? "pending"
            : "registered"
        }`}
      >
        {student.registrationStatus || "Registered"}
      </span>
    </div>
  );

  return (
    <div className="teacher-dashboard">

      {/* HEADER */}
      <header className="teacher-dashboard-header">
        <div>
          <h2>EduPortal</h2>
          <p>Teacher Dashboard</p>
        </div>

        <button
          onClick={onLogout}
          className="teacher-logout-btn"
        >
          Logout
        </button>
      </header>

      <main className="teacher-dashboard-main">

        {/* HOME */}
        {screen === "home" && (
          <>
            <section className="teacher-profile-card">
              <h3>
                Welcome,{" "}
                {teacher?.name ||
                  teacher?.teacherName ||
                  "Teacher"}
              </h3>
              <p>अपना कार्य चुनें।</p>
            </section>

            <h3 className="teacher-section-title">
              Teacher Services
            </h3>

            <div className="teacher-menu-grid">

              <button
                className="teacher-menu-card"
                onClick={() =>
                  openStudentScreen("all", "students")
                }
              >
                <span>👨‍🎓</span>
                <strong>All Students</strong>
                <small>सभी विद्यार्थियों की सूची</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() =>
                  openStudentScreen("my-class", "myClass")
                }
              >
                <span>🏫</span>
                <strong>My Class Students</strong>
                <small>अपनी कक्षा के विद्यार्थी</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() =>
                  openStudentScreen("all", "search")
                }
              >
                <span>🔍</span>
                <strong>Search Students</strong>
                <small>
                  नाम, Admission No. या Mobile से खोजें
                </small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() => openScreen("admission")}
              >
                <span>📝</span>
                <strong>Bulk Admission</strong>
                <small>विद्यार्थियों का प्रवेश</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() => openScreen("videos")}
              >
                <span>🎬</span>
                <strong>Video Management</strong>
                <small>YouTube Videos</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() => openScreen("notes")}
              >
                <span>📚</span>
                <strong>Notes Management</strong>
                <small>Study Notes</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() => openScreen("qa")}
              >
                <span>✍️</span>
                <strong>Subjective Q&A</strong>
                <small>Question and Answer</small>
              </button>

              <button
                className="teacher-menu-card"
                onClick={() => openScreen("mcq")}
              >
                <span>❓</span>
                <strong>MCQ Management</strong>
                <small>Objective Questions</small>
              </button>

            </div>
          </>
        )}

        {/* STUDENTS AND SEARCH */}
        {isStudentScreen && (
          <section className="teacher-student-list">

            <h3>{screenTitles[screen]}</h3>

            {screen === "search" && (
              <div className="student-search-box">
                <input
                  type="search"
                  placeholder="नाम / Admission No. / Mobile"
                  value={searchText}
                  onChange={(e) =>
                    setSearchText(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSearch();
                    }
                  }}
                />

                <button onClick={handleSearch}>
                  🔍 Search
                </button>

                <button
                  className="student-clear-btn"
                  onClick={clearSearch}
                >
                  Clear
                </button>
              </div>
            )}

            {loadingStudents && (
              <p className="student-loading">
                विद्यार्थी लोड हो रहे हैं...
              </p>
            )}

            {studentError && (
              <p className="student-error">
                {studentError}
              </p>
            )}

            {!loadingStudents && !studentError && (
              <>
                <p className="student-total">
                  कुल विद्यार्थी: <strong>{totalStudents}</strong>
                </p>

                {students.length === 0 ? (
                  <p className="student-empty">
                    कोई विद्यार्थी उपलब्ध नहीं है।
                  </p>
                ) : (
                  <div className="student-list-cards">
                    {students.map(renderStudentCard)}
                  </div>
                )}

                <p className="student-page-info">
                  Page {page} of {totalPages}
                </p>
              </>
            )}

          </section>
        )}

        {/* OTHER MODULES */}
        {screen === "admission" && (
          <TeacherBulkAdmission />
        )}

        {screen === "videos" && (
          <TeacherVideoManagement />
        )}

        {screen === "notes" && (
          <TeacherNotesManagement />
        )}

        {screen === "qa" && (
          <TeacherQAManagement />
        )}

        {screen === "mcq" && (
          <TeacherMCQManagement />
        )}

        {/* NAVIGATION */}
        {screen !== "home" && (
          <nav className="screen-navigation">

            <button onClick={goBack}>
              ← Back
            </button>

            <button onClick={goHome}>
              🏠 Home
            </button>

            <button
              onClick={goNext}
              disabled={
                isStudentScreen
                  ? page >= totalPages
                  : modules.findIndex(
                      (item) => item.id === screen
                    ) === modules.length - 1
              }
            >
              Next →
            </button>

          </nav>
        )}

      </main>
    </div>
  );
}

export default TeacherDashboard;
