
const express = require("express");
const router = express.Router();

const {
  getMySectionSubjects,
  updateMySectionSubjects
} = require("../controllers/schoolSubjectAssignmentController");

const { protect } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");

// All routes require School Admin login
router.use(protect);
router.use(authorize("admin"));

// Get subjects of a section
router.get(
  "/:classId/:sectionId",
  getMySectionSubjects
);

// Save / Update section subjects
router.put(
  "/:classId/:sectionId",
  updateMySectionSubjects
);

module.exports = router;
