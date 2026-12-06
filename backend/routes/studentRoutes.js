
const express = require("express");
const router = express.Router();

const {
  getAllStudents,
  getMyClassStudents,
  getStudentById,
  updateStudent,
  updateStudentStatus
} = require("../controllers/studentController");

const {
  getStudentSubjects,
  assignStudentSubjects
} = require("../controllers/studentSubjectController");

const { protect } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");

// All routes require authentication
router.use(protect);

// ======================================
// 1. VIEW ALL STUDENTS
// Admin only
// ======================================

router.get(
  "/",
  authorize("admin"),
  getAllStudents
);

// ======================================
// 2. TEACHER ASSIGNED CLASS STUDENTS
// Teacher only
// ======================================

router.get(
  "/my-class",
  authorize("teacher"),
  getMyClassStudents
);

// ======================================
// 3. VIEW ONE STUDENT
// Admin only
// ======================================

router.get(
  "/:id/:recordType",
  authorize("admin"),
  getStudentById
);

// ======================================
// 4. GET STUDENT SUBJECTS
// Admin only
// ======================================

router.get(
  "/:id/:recordType/subjects",
  authorize("admin"),
  getStudentSubjects
);

// ======================================
// 5. ASSIGN / UPDATE STUDENT SUBJECTS
// Admin only
// ======================================

router.put(
  "/:id/:recordType/subjects",
  authorize("admin"),
  assignStudentSubjects
);

// ======================================
// 6. UPDATE STUDENT
// Admin only
// ======================================

router.put(
  "/:id/:recordType",
  authorize("admin"),
  updateStudent
);

// ======================================
// 7. ACTIVATE / DEACTIVATE STUDENT
// Admin only
// ======================================

router.patch(
  "/:id/:recordType/status",
  authorize("admin"),
  updateStudentStatus
);

module.exports = router;
