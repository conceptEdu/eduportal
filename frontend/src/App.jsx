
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
import CreateStudentAdmission from "./pages/CreateStudentAdmission";
import ViewStudents from "./pages/ViewStudents";
import UpdateStudent from "./pages/UpdateStudent";
import DeleteStudent from "./pages/DeleteStudent";
import AssignStudentSubjects from "./pages/AssignStudentSubjects";
import ManageSectionSubjects from "./pages/ManageSectionSubjects";
import ManageGlobalSectionSelection from "./pages/ManageGlobalSectionSelection";
import StudentDashboard from "./pages/StudentDashboard";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import AddSchool from "./pages/AddSchool";
import ViewSchools from "./pages/ViewSchools";
import ManageClasses from "./pages/ManageClasses";
import ManageSections from "./pages/ManageSections";
import ManageStreams from "./pages/ManageStreams";
import ManageSubjects from "./pages/ManageSubjects";
import ManageGlobalSubjects from "./pages/ManageGlobalSubjects";
import ManageGlobalClasses from "./pages/ManageGlobalClasses";
import ManageGlobalStreams from "./pages/ManageGlobalStreams";
import ManageGlobalSections from "./pages/ManageGlobalSections";
import ManageChapters from "./pages/ManageChapters";
import CreateSchoolAdmin from "./pages/CreateSchoolAdmin";
import ViewSchoolAdmins from "./pages/ViewSchoolAdmins";
import UpdateSchoolAdmin from "./pages/UpdateSchoolAdmin";
import ManageSchoolAdminStatus from "./pages/ManageSchoolAdminStatus";

import StudentRegistration from "./components/StudentRegistration";
import StudentLogin from "./components/StudentLogin";

import "./App.css";

const getHostname = () => window.location.hostname.toLowerCase();

const getSchoolName = (hostname) => {
  if (hostname === "knhs.portalssp.in") {
    return "K.N. PLUS 2 HIGH SCHOOL ICHAK";
  }

  if (hostname === "phskandsar.portalssp.in") {
    return "PROJECT PLUS 2 HIGH SCHOOL KANDSAR";
  }

  return "";
};

function App() {
  const hostname = getHostname();

  const isMainPortal = hostname === "portalssp.in";
  const schoolName = getSchoolName(hostname);
  const isSchoolPortal = Boolean(schoolName);

  // =====================================
  // SUPER ADMIN SESSION
  // =====================================

  const [superAdmin, setSuperAdmin] = useState(() => {
    if (!isMainPortal) return null;

    try {
      const token = sessionStorage.getItem("superadmin_token");
      const userData = sessionStorage.getItem("superadmin_user");
      const user = userData ? JSON.parse(userData) : null;

      if (!token || !user || user.role !== "superadmin") {
        return null;
      }

      return user;
    } catch {
      return null;
    }
  });

  const [mainPortalStep, setMainPortalStep] = useState(() => {
    if (!isMainPortal) return "home";

    try {
      const token = sessionStorage.getItem("superadmin_token");
      const userData = sessionStorage.getItem("superadmin_user");
      const user = userData ? JSON.parse(userData) : null;

      if (token && user?.role === "superadmin") {
        return "superadmin-dashboard";
      }
    } catch {
      return "superadmin-login";
    }

    return "superadmin-login";
  });

  // =====================================
  // SCHOOL NAVIGATION STATE
  // =====================================

  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedStream, setSelectedStream] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);

  const [history, setHistory] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // =====================================
  // SCHOOL USER SESSION
  // =====================================

  const [savedUser] = useState(() => {
    if (!isSchoolPortal) return null;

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

  // =====================================
  // SUPER ADMIN LOGIN
  // =====================================

  const handleSuperAdminLogin = (user) => {
    setSuperAdmin(user);
    setMainPortalStep("superadmin-dashboard");
  };

  // =====================================
  // SUPER ADMIN ACTIONS
  // =====================================

  const handleSuperAdminAction = (action) => {
    const actionSteps = {
      "add-school": "add-school",
      "view-schools": "view-schools",
      "update-school": "update-school",
      "delete-school": "delete-school",

      "view-school-admins": "view-school-admins",
      "add-school-admin": "add-school-admin",
      "update-school-admin": "update-school-admin",
      "manage-school-admin-status": "manage-school-admin-status",

      // Old School-wise Management
      "manage-classes": "manage-classes",
      "manage-sections": "manage-sections",
      "manage-streams": "manage-streams",
      "manage-subjects": "manage-subjects",

      // Global Master Management
      "manage-global-classes": "manage-global-classes",
      "manage-global-streams": "manage-global-streams",
      "manage-global-subjects": "manage-global-subjects",
      "manage-global-sections": "manage-global-sections",

      // Chapter Management
      "manage-chapters": "manage-chapters"
    };

    if (actionSteps[action]) {
      setMainPortalStep(actionSteps[action]);
      return;
    }

    alert("यह सुविधा अगले चरण में विकसित की जाएगी।");
  };

  const handleSuperAdminLogout = () => {
    sessionStorage.removeItem("superadmin_token");
    sessionStorage.removeItem("superadmin_user");

    setSuperAdmin(null);
    setMainPortalStep("superadmin-login");
  };

  // =====================================
  // SCHOOL NAVIGATION
  // =====================================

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

  // =====================================
  // SCHOOL LOGIN HANDLERS
  // =====================================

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
    sessionStorage.setItem("eduportal_user", JSON.stringify(user));

    setStudent(user);
    setTeacher(null);
    setAdmin(null);
    setHistory([]);
    setStep("student-dashboard");
  };

  // =====================================
  // SCHOOL ADMIN ACTIONS
  // =====================================

  const handleAdminAction = (action) => {
    const actionSteps = {
      "create-teacher": "create-teacher",
      "view-teachers": "view-teachers",
      "update-teacher": "update-teacher",
      "delete-teacher": "delete-teacher",

      "add-student": "create-student-admission",
      "view-students": "view-students",
      "delete-student": "delete-students",

      "assign-student-subjects": "assign-student-subjects",
      "manage-section-subjects": "manage-section-subjects",
      "manage-global-section-selection": "manage-global-section-selection"
    };

    if (actionSteps[action]) {
      setStep(actionSteps[action]);
      return;
    }

    alert("यह सुविधा अभी विकसित की जानी है।");
  };

  // =====================================
  // STUDENT MANAGEMENT
  // =====================================

  const handleUpdateStudent = (studentRecord) => {
    setSelectedStudent(studentRecord);
    setStep("update-student");
  };

  const handleAssignStudentSubjects = (studentRecord) => {
    setSelectedStudent(studentRecord);
    setStep("assign-student-subjects");
  };

  const handleStudentUpdated = () => {
    setStep("view-students");
  };

  // =====================================
  // SCHOOL LOGOUT HANDLERS
  // =====================================

  const handleAdminLogout = () => {
    sessionStorage.removeItem("eduportal_token");
    sessionStorage.removeItem("eduportal_user");

    setAdmin(null);
    setTeacher(null);
    setStudent(null);
    setSelectedStudent(null);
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

  // =====================================
  // MAIN SUPER ADMIN PORTAL
  // =====================================

  if (isMainPortal) {
    return (
      <div className="app">

        {mainPortalStep === "superadmin-login" && (
          <SuperAdminLogin onLogin={handleSuperAdminLogin} />
        )}

        {mainPortalStep === "superadmin-dashboard" && superAdmin && (
          <SuperAdminDashboard
            admin={superAdmin}
            onLogout={handleSuperAdminLogout}
            onAction={handleSuperAdminAction}
          />
        )}

        {mainPortalStep === "add-school" && superAdmin && (
          <AddSchool
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onSuccess={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "view-schools" && superAdmin && (
          <ViewSchools
            mode="view"
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "update-school" && superAdmin && (
          <ViewSchools
            mode="update"
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "delete-school" && superAdmin && (
          <ViewSchools
            mode="delete"
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "view-school-admins" && superAdmin && (
          <ViewSchoolAdmins
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "add-school-admin" && superAdmin && (
          <CreateSchoolAdmin
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "update-school-admin" && superAdmin && (
          <UpdateSchoolAdmin
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "manage-school-admin-status" && superAdmin && (
          <ManageSchoolAdminStatus
            onBack={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Old School-wise Management - Preserved */}

        {mainPortalStep === "manage-classes" && superAdmin && (
          <ManageClasses
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "manage-sections" && superAdmin && (
          <ManageSections
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {mainPortalStep === "manage-streams" && superAdmin && (
          <ManageStreams
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Global Class Master */}

        {mainPortalStep === "manage-global-classes" && superAdmin && (
          <ManageGlobalClasses
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Global Stream Master */}

        {mainPortalStep === "manage-global-streams" && superAdmin && (
          <ManageGlobalStreams
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Global Subject Master */}

        {mainPortalStep === "manage-global-subjects" && superAdmin && (
          <ManageGlobalSubjects
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Global Section Master */}

        {mainPortalStep === "manage-global-sections" && superAdmin && (
          <ManageGlobalSections
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Old Subject Management - Preserved */}

        {mainPortalStep === "manage-subjects" && superAdmin && (
          <ManageSubjects
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

        {/* Chapter Management */}

        {mainPortalStep === "manage-chapters" && superAdmin && (
          <ManageChapters
            onBack={() => setMainPortalStep("superadmin-dashboard")}
            onHome={() => setMainPortalStep("superadmin-dashboard")}
          />
        )}

      </div>
    );
  }

  // =====================================
  // BLOCK UNKNOWN DOMAINS
  // =====================================

  if (!isSchoolPortal) {
    return (
      <main className="container">
        <h2>Portal Not Found</h2>
        <p>This domain is not registered for EduPortal.</p>
      </main>
    );
  }

  // =====================================
  // SCHOOL HOME
  // =====================================

  return (
    <div className="app">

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

      {step === "admin-login" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>
          <AdminLogin onLogin={handleAdminLogin} />
        </div>
      )}

      {step === "teacher-login" && (
        <div>
          <button onClick={() => setStep("home")}>
            ← Back to Home
          </button>
          <TeacherLogin onLogin={handleTeacherLogin} />
        </div>
      )}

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

      {step === "admin-dashboard" && admin && (
        <AdminDashboard
          admin={admin}
          onLogout={handleAdminLogout}
          onAction={handleAdminAction}
        />
      )}

      {step === "create-student-admission" && admin && (
        <CreateStudentAdmission
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "view-students" && admin && (
        <ViewStudents
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
          onUpdate={handleUpdateStudent}
          onAssignSubjects={handleAssignStudentSubjects}
        />
      )}

      {step === "update-student" && admin && (
        <UpdateStudent
          student={selectedStudent}
          onBack={() => setStep("view-students")}
          onHome={() => setStep("admin-dashboard")}
          onUpdated={handleStudentUpdated}
        />
      )}

      {step === "assign-student-subjects" && admin && selectedStudent && (
        <AssignStudentSubjects
          student={selectedStudent}
          onBack={() => setStep("view-students")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "manage-section-subjects" && admin && (
        <ManageSectionSubjects
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}
      {step === "manage-global-section-selection" && admin && (
       <ManageGlobalSectionSelection
         onBack={() => setStep("admin-dashboard")}
         onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "delete-students" && admin && (
        <DeleteStudent
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "create-teacher" && (
        <CreateTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "view-teachers" && (
        <ViewTeachers
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "update-teacher" && (
        <UpdateTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "delete-teacher" && (
        <DeleteTeacher
          onBack={() => setStep("admin-dashboard")}
          onHome={() => setStep("admin-dashboard")}
        />
      )}

      {step === "teacher-dashboard" && teacher && (
        <TeacherDashboard
          teacher={teacher}
          onLogout={handleTeacherLogout}
          onManageVideos={() => setStep("teacher-videos")}
        />
      )}

      {step === "teacher-videos" && (
        <TeacherVideoManagement />
      )}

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
