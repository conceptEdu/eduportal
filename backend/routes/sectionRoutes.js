
const express = require("express");
const router = express.Router();

const {
  createSection,
  getSections,
  deactivateSection
} = require("../controllers/sectionController");

const {
  getMyGlobalSectionSelections,
  updateMyGlobalSectionSelections
} = require("../controllers/schoolSectionSelectionController");

const { protect } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");

// All routes require Admin login
router.use(protect);
router.use(authorize("admin"));

// =====================================
// GLOBAL SECTION SELECTION
// =====================================

// Get Global Sections for selected Class
router.get(
  "/global-selections",
  getMyGlobalSectionSelections
);

// Save selected Global Sections
router.put(
  "/global-selections",
  updateMyGlobalSectionSelections
);

// =====================================
// OLD SECTION APIs - PRESERVED
// =====================================

router.post("/", createSection);
router.get("/", getSections);
router.patch("/:id/deactivate", deactivateSection);

module.exports = router;
