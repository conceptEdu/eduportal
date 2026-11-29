
import { useState } from "react";

import StreamSelection from "./pages/StreamSelection";
import SubjectSelection from "./pages/SubjectSelection";
import ChapterSelection from "./pages/ChapterSelection";
import ChapterContentHub from "./pages/ChapterContentHub";
import TeacherVideoManagement from "./pages/TeacherVideoManagement";

import TeacherLogin from "./pages/TeacherLogin";
import TeacherDashboard from "./pages/TeacherDashboard";

import StudentRegistration from "./components/StudentRegistration";
import StudentLogin from "./components/StudentLogin";
import StudentDashboard from "./pages/StudentDashboard";

import "./App.css";

// Identify school using current subdomain
const getSchoolName = () => {
  const hostname = window.location.hostname.toLowerCase();

  if (hostname === "knhs.portalssp.in") {
    return "K.N. PLUS 2 HIGH SCHOOL ICHAK";
  }

  if (hostname === "phskandsar.portalssp.in") {
    return "PROJECT PLUS 2 HIGH SCHOOL KANDSAR";
  }

  return "EduPortal";
};

function App() {
  const schoolName = getSchoolName();

  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedStream, setSelectedStream] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);

  const [history, setHistory] = useState([]);

  const [savedUser] = useState(() => {
    try {
      const token = sessionStorage.getItem("eduportal_token");
      const userData = sessionStorage.getItem("eduportal_user");
      const user = userData ? JSON.parse(userData) : null;

      if (!token || !user || !user.role) return null;

      if (!["student", "teacher", "admin"].includes(user.role)) {
        return null;
      }

      return user;
    } catch {
      return null;
    }
  });

  const [teacher, setTeacher] = useState(
    savedUser && ["teacher", "admin"].includes(savedUser.role)
      ? savedUser
      : null
  );

  const [student, setStudent] = useState(
    savedUser?.role === "student" ? savedUser : null
  );

  const [step, setStep] = useState(() => {
    if (!savedUser) return "home";

    return savedUser.role === "student"
      ? "student-dashboard"
      : "teacher-dashboard";
  });

  // Current Page
  const getCurrentPage = () => ({
    step,
    selectedClass,
    selectedStream,
    selectedSubject,
    selectedChapter
  });

  // Restore Page
  const restorePage = (page) => {
    setStep(page.step);
    setSelectedClass(page.selectedClass);
    setSelectedStream(page.selectedStream);
    setSelectedSubject(page.selectedSubject);
    setSelectedChapter(page.selectedChapter);
  };

  // Navigation
  const navigate = (nextStep, changes = {}) => {
    const currentPage = getCurrentPage();

    const nextPage = {
      ...currentPage,
      ...changes,
      step: nextStep
    };

    setHistory((prev) => [...prev, currentPage]);
    restorePage(nextPage);
  };

  // Back
  const handleBack = () => {
    if (history.length === 0) {
      setStep(student ? "student-dashboard" : "home");
      return;
    }

    const previousPage = history[history.length - 1];

    setHistory((prev) => prev.slice(0, -1));
    restorePage(previousPage);
  };

  // Home
  const handleHome = () => {
    setHistory([]);
    setSelectedClass(null);
    setSelectedStream(null);
    setSelectedSubject(null);
    setSelectedChapter(null);

    setStep(student ? "student-dashboard" : "home");
  };

  // Teacher Login
  const handleTeacherLogin = (user) => {
    setTeacher(user);
    setStudent(null);
    setHistory([]);
    setStep("teacher-dashboard");
  };

  // Student Login
  const handleStudentLogin = (user) => {
    setStudent(user);
    setTeacher(null);
    setHistory([]);
    setStep("student-dashboard");
  };

  // Teacher Logout
  const handleTeacherLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setTeacher(null);
    setStudent(null);
    handleHome();
  };

  // Student Logout
  const handleStudentLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setStudent(null);
    setTeacher(null);
    setHistory([]);
    setStep("home");
  };

  return (
    <div className="app">

      {/* School Home Page */}
      {step === "home" && (
        <main className="container">
          <div className="school-home">
            <div className="school-logo">
              <span role="img" aria-label="School">
                🏫
              </span>
            </div>

            <h1>{schoolName}</h1>
            <h2>EduPortal</h2>

            <p>
              Welcome to the School Learning Portal
            </p>

            <div className="school-login-options">

              <button
                className="login-button"
                onClick={() => setStep("teacher-login")}
              >
                Teacher Login
              </button>

              <button
                className="login-button"
                onClick={() => setStep("student-login")}
              >
                Student Login
              </button>

              <button
                className="registration-button"
                onClick={() => setStep("student-registration")}
              >
                Student Registration
              </button>

            </div>
          </div>
        </main>
      )}

      {/* Teacher Login */}
      {step === "teacher-login" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>

          <TeacherLogin onLogin={handleTeacherLogin} />
        </div>
      )}

      {/* Student Login */}
      {step === "student-login" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>

          <StudentLogin
            onLogin={handleStudentLogin}
            onRegister={() => setStep("student-registration")}
          />
        </div>
      )}

      {/* Student Registration */}
      {step === "student-registration" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>

          <StudentRegistration
            onRegistered={handleStudentLogin}
          />
        </div>
      )}

      {/* Teacher Dashboard */}
      {step === "teacher-dashboard" && teacher && (
        <TeacherDashboard
          teacher={teacher}
          onLogout={handleTeacherLogout}
          onManageVideos={() => setStep("teacher-videos")}
        />
      )}

      {/* Teacher Videos */}
      {step === "teacher-videos" && (
        <TeacherVideoManagement />
      )}

      {/* Student Dashboard */}
      {step === "student-dashboard" && student && (
        <StudentDashboard
          student={student}
          onLogout={handleStudentLogout}
          onOpenChapter={(chapter) => {
            setSelectedChapter(chapter);
            setStep("hub");
          }}
        />
      )}

      {/* Stream Selection */}
      {step === "stream" && selectedClass && (
        <StreamSelection
          classId={selectedClass._id}
          onBack={handleBack}
          onNext={(streamId) =>
            navigate("subject", {
              selectedStream: streamId
            })
          }
          onHome={handleHome}
        />
      )}

      {/* Subject Selection */}
      {step === "subject" && selectedClass && (
        <SubjectSelection
          classId={selectedClass._id}
          streamId={selectedStream}
          onBack={handleBack}
          onNext={(subject) =>
            navigate("chapter", {
              selectedSubject: subject
            })
          }
          onHome={handleHome}
        />
      )}

      {/* Chapter Selection */}
      {step === "chapter" && selectedSubject && (
        <ChapterSelection
          subjectId={selectedSubject._id}
          onBack={handleBack}
          onNext={(chapter) =>
            navigate("hub", {
              selectedChapter: chapter
            })
          }
          onHome={handleHome}
        />
      )}

      {/* Chapter Content */}
      {step === "hub" && selectedChapter && (
        <ChapterContentHub
          chapter={selectedChapter}
          onBack={handleBack}
          onHome={handleHome}
        />
      )}

    </div>
  );
}

export default App;
