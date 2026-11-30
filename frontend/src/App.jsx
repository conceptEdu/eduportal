
import { useState } from "react";

import StreamSelection from "./pages/StreamSelection";
import SubjectSelection from "./pages/SubjectSelection";
import ChapterSelection from "./pages/ChapterSelection";
import ChapterContentHub from "./pages/ChapterContentHub";
import TeacherVideoManagement from "./pages/TeacherVideoManagement";

import TeacherLogin from "./pages/TeacherLogin";
import AdminLogin from "./pages/AdminLogin";

import TeacherDashboard from "./pages/TeacherDashboard";
import AdminDashboard from "./pages/AdminDashboard";

import CreateTeacher from "./pages/CreateTeacher";
import ViewTeachers from "./pages/ViewTeachers";
import UpdateTeacher from "./pages/UpdateTeacher";
import DeleteTeacher from "./pages/DeleteTeacher";

import StudentRegistration from "./components/StudentRegistration";
import StudentLogin from "./components/StudentLogin";
import StudentDashboard from "./pages/StudentDashboard";

import "./App.css";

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

  const [admin, setAdmin] = useState(
    savedUser?.role === "admin" ? savedUser : null
  );

  const [teacher, setTeacher] = useState(
    savedUser?.role === "teacher" ? savedUser : null
  );

  const [student, setStudent] = useState(
    savedUser?.role === "student" ? savedUser : null
  );

  const [step, setStep] = useState(() => {
    if (!savedUser) return "home";

    if (savedUser.role === "admin") return "admin-dashboard";
    if (savedUser.role === "teacher") return "teacher-dashboard";

    return "student-dashboard";
  });

  const getCurrentPage = () => ({
    step,
    selectedClass,
    selectedStream,
    selectedSubject,
    selectedChapter
  });

  const restorePage = (page) => {
    setStep(page.step);
    setSelectedClass(page.selectedClass);
    setSelectedStream(page.selectedStream);
    setSelectedSubject(page.selectedSubject);
    setSelectedChapter(page.selectedChapter);
  };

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

  const handleBack = () => {
    if (history.length === 0) {
      if (admin) setStep("admin-dashboard");
      else if (teacher) setStep("teacher-dashboard");
      else if (student) setStep("student-dashboard");
      else setStep("home");

      return;
    }

    const previousPage = history[history.length - 1];

    setHistory((prev) => prev.slice(0, -1));
    restorePage(previousPage);
  };

  const handleHome = () => {
    setHistory([]);
    setSelectedClass(null);
    setSelectedStream(null);
    setSelectedSubject(null);
    setSelectedChapter(null);

    if (admin) setStep("admin-dashboard");
    else if (teacher) setStep("teacher-dashboard");
    else if (student) setStep("student-dashboard");
    else setStep("home");
  };

  const handleTeacherLogin = (user) => {
    if (user.role !== "teacher") return;

    sessionStorage.setItem("eduportal_user", JSON.stringify(user));

    setTeacher(user);
    setAdmin(null);
    setStudent(null);
    setHistory([]);
    setStep("teacher-dashboard");
  };

  const handleAdminLogin = (user) => {
    if (user.role !== "admin") return;

    sessionStorage.setItem("eduportal_user", JSON.stringify(user));

    setAdmin(user);
    setTeacher(null);
    setStudent(null);
    setHistory([]);
    setStep("admin-dashboard");
  };

  const handleStudentLogin = (user) => {
    setStudent(user);
    setTeacher(null);
    setAdmin(null);
    setHistory([]);
    setStep("student-dashboard");
  };

  const handleAdminAction = (action) => {
    const actionSteps = {
      "create-teacher": "create-teacher",
      "view-teachers": "view-teachers",
      "update-teacher": "update-teacher",
      "delete-teacher": "delete-teacher"
    };

    if (actionSteps[action]) {
      setStep(actionSteps[action]);
      return;
    }

    alert("यह सुविधा अभी विकसित की जानी है।");
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setAdmin(null);
    setTeacher(null);
    setStudent(null);
    setHistory([]);
    setStep("home");
  };

  const handleTeacherLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setTeacher(null);
    setAdmin(null);
    setStudent(null);
    setHistory([]);
    setStep("home");
  };

  const handleStudentLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setStudent(null);
    setTeacher(null);
    setAdmin(null);
    setHistory([]);
    setStep("home");
  };

  return (
    <div className="app">

      {/* School Home */}
      {step === "home" && (
        <main className="container">
          <div className="school-home">
            <div className="school-logo">
              <span role="img" aria-label="School">🏫</span>
            </div>

            <h1>{schoolName}</h1>
            <h2>EduPortal</h2>

            <p>Welcome to the School Learning Portal</p>

            <div className="school-login-options">
              <button
                className="login-button"
                onClick={() => setStep("admin-login")}
              >
                Admin Login
              </button>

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

      {/* Admin Login */}
      {step === "admin-login" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>

          <AdminLogin onLogin={handleAdminLogin} />
        </div>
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

      {/* Admin Dashboard */}
      {step === "admin-dashboard" && admin && (
        <AdminDashboard
          admin={admin}
          onLogout={handleAdminLogout}
          onAction={handleAdminAction}
        />
      )}

      {/* Add Teacher */}
      {step === "create-teacher" && (
        <CreateTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {/* View Teachers */}
      {step === "view-teachers" && (
        <ViewTeachers
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {/* Update Teacher */}
      {step === "update-teacher" && (
        <UpdateTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {/* Delete Teacher */}
      {step === "delete-teacher" && (
        <DeleteTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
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
