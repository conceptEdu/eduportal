
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

// ========================================
// RATE LIMIT CONFIGURATION
// ========================================

const createRateLimiter = (windowMs, limit, message) => {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
      success: false,
      message
    },

    handler: (req, res) => {
      return res.status(429).json({
        success: false,
        message,
        retryAfter: res.getHeader("Retry-After")
      });
    }
  });
};

// Teacher Login: 10 attempts per 15 minutes
const teacherLoginLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many teacher login attempts. Please try again after 15 minutes."
);

// Student Login: 10 attempts per 15 minutes
const studentLoginLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many student login attempts. Please try again after 15 minutes."
);

// Admission PIN Verification: 10 requests per 15 minutes
const admissionVerifyLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many admission verification requests. Please try again later."
);

// Student Registration: 5 attempts per 15 minutes
const studentRegisterLimiter = createRateLimiter(
  15 * 60 * 1000,
  5,
  "Too many registration attempts. Please try again later."
);

// ========================================
// CONTROLLERS
// ========================================

const {
  createStudentAdmission,
  importStudentAdmissionsFile,
  importStudentAdmissionsSheet,
  importStudentAdmissionsPaste
} = require("../controllers/studentAdmissionController");

const {
  verifyStudentAdmission,
  registerStudent
} = require("../controllers/studentAuthController");

const upload = require("../middlewares/uploadMiddleware");

const {
  loginTeacher,
  createTeacher,
  loginStudent
} = require("../controllers/authController");

const {
  getTeachers,
  updateTeacher,
  deleteTeacher
} = require("../controllers/teacherController");

const { protect } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");

// ========================================
// TEACHER AUTHENTICATION
// ========================================

router.post(
  "/teacher-login",
  teacherLoginLimiter,
  loginTeacher
);

// ========================================
// STUDENT AUTHENTICATION
// ========================================

router.post(
  "/student/login",
  studentLoginLimiter,
  loginStudent
);

// ========================================
// AUTH TEST
// ========================================

router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth Route Working"
  });
});

// ========================================
// TEACHER MANAGEMENT - ADMIN ONLY
// ========================================

router.post(
  "/create-teacher",
  protect,
  authorize("admin"),
  createTeacher
);

router.get(
  "/teachers",
  protect,
  authorize("admin"),
  getTeachers
);

router.put(
  "/teachers/:teacherId",
  protect,
  authorize("admin"),
  updateTeacher
);

router.delete(
  "/teachers/:teacherId",
  protect,
  authorize("admin"),
  deleteTeacher
);

// ========================================
// STUDENT ADMISSION - ADMIN ONLY
// ========================================

router.post(
  "/create-student-admission",
  protect,
  authorize("admin"),
  createStudentAdmission
);

// ========================================
// BULK IMPORT - ADMIN ONLY
// ========================================

router.post(
  "/bulk-student-admission/file",
  protect,
  authorize("admin"),
  upload.single("file"),
  importStudentAdmissionsFile
);

router.post(
  "/bulk-student-admission/sheet",
  protect,
  authorize("admin"),
  importStudentAdmissionsSheet
);

router.post(
  "/bulk-student-admission/paste",
  protect,
  authorize("admin"),
  importStudentAdmissionsPaste
);

// ========================================
// STUDENT ADMISSION VERIFICATION
// ========================================

router.post(
  "/student/verify-admission",
  admissionVerifyLimiter,
  verifyStudentAdmission
);

// ========================================
// STUDENT REGISTRATION
// ========================================

router.post(
  "/student/register",
  studentRegisterLimiter,
  registerStudent
);

module.exports = router;
