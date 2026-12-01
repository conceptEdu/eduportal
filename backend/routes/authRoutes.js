
const express = require("express");
const router = express.Router();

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

// Teacher Login
router.post("/teacher-login", loginTeacher);

// Student Login
router.post("/student/login", loginStudent);

// Auth Test
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth Route Working"
  });
});

// Create Teacher - Admin only
router.post(
  "/create-teacher",
  protect,
  authorize("admin"),
  createTeacher
);

// View Teachers - Admin only
router.get(
  "/teachers",
  protect,
  authorize("admin"),
  getTeachers
);

// Update Teacher - Admin only
router.put(
  "/teachers/:teacherId",
  protect,
  authorize("admin"),
  updateTeacher
);

// Delete Teacher - Admin only
router.delete(
  "/teachers/:teacherId",
  protect,
  authorize("admin"),
  deleteTeacher
);

// Create Student Admission - Admin only
router.post(
  "/create-student-admission",
  protect,
  authorize("admin"),
  createStudentAdmission
);

// Excel / CSV Bulk Import - Admin only
router.post(
  "/bulk-student-admission/file",
  protect,
  authorize("admin"),
  upload.single("file"),
  importStudentAdmissionsFile
);

// Google Sheets Bulk Import - Admin only
router.post(
  "/bulk-student-admission/sheet",
  protect,
  authorize("admin"),
  importStudentAdmissionsSheet
);

// Copy-Paste Bulk Import - Admin only
router.post(
  "/bulk-student-admission/paste",
  protect,
  authorize("admin"),
  importStudentAdmissionsPaste
);

// Student Admission Verification
router.post(
  "/student/verify-admission",
  verifyStudentAdmission
);

// Student Registration
router.post(
  "/student/register",
  registerStudent
);

module.exports = router;
