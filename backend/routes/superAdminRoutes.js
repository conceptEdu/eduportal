
const express = require("express");
const router = express.Router();

const {
  loginSuperAdmin,
  createSuperAdmin
} = require("../controllers/superAdminController");

const {
  createSchool,
  getSchools,
  updateSchool,
  deleteSchool,
  activateSchool
} = require("../controllers/schoolController");

const {
  createSchoolAdmin,
  getSchoolAdmins,
  updateSchoolAdmin,
  updateSchoolAdminStatus
} = require("../controllers/schoolAdminController");

const {
  createClass,
  getSchoolClasses,
  updateClass,
  updateClassStatus
} = require("../controllers/classController");

const {
  createSchoolSection,
  getSchoolSections,
  updateSchoolSection,
  updateSchoolSectionStatus
} = require("../controllers/sectionController");

const {
  createSchoolStream,
  getSchoolStreams,
  updateSchoolStream,
  updateSchoolStreamStatus
} = require("../controllers/streamController");

const {
  createSchoolSubject,
  getSchoolSubjects,
  updateSchoolSubject,
  updateSchoolSubjectStatus
} = require("../controllers/subjectController");

const {
  createGlobalSubject,
  getGlobalSubjects,
  updateGlobalSubject,
  updateGlobalSubjectStatus
} = require("../controllers/globalSubjectController");

const {
  createGlobalClass,
  getGlobalClasses,
  updateGlobalClass,
  updateGlobalClassStatus
} = require("../controllers/globalClassController");

const {
  createGlobalStream,
  getGlobalStreams,
  updateGlobalStream,
  updateGlobalStreamStatus
} = require("../controllers/globalStreamController");

const {
  createCurriculumChapter,
  getCurriculumChapters,
  updateCurriculumChapter,
  deleteCurriculumChapter,
  updateCurriculumChapterStatus
} = require("../controllers/curriculumChapterController");

// Section-wise Common Subject Assignment
const {
  getSchoolSectionSubjects,
  updateSchoolSectionSubjects
} = require("../controllers/schoolSubjectAssignmentController");


const {
  createGlobalSection,
  getGlobalSections,
  updateGlobalSection,
  updateGlobalSectionStatus
} = require("../controllers/globalSectionController");

const {
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// =====================================
// SUPER ADMIN LOGIN
// =====================================

router.post("/login", loginSuperAdmin);

// =====================================
// SUPER ADMIN AUTHENTICATION
// =====================================

router.use(protectSuperAdmin);

router.post("/create", createSuperAdmin);

// =====================================
// SCHOOL MANAGEMENT
// =====================================

router.post("/schools", createSchool);
router.get("/schools", getSchools);
router.put("/schools/:id", updateSchool);
router.delete("/schools/:id", deleteSchool);
router.patch("/schools/:id/activate", activateSchool);

// =====================================
// SCHOOL ADMIN MANAGEMENT
// =====================================

router.post("/school-admins", createSchoolAdmin);
router.get("/school-admins", getSchoolAdmins);
router.put("/school-admins/:id", updateSchoolAdmin);
router.patch("/school-admins/:id/status", updateSchoolAdminStatus);

// =====================================
// OLD SCHOOL-WISE CLASS APIs
// Preserved for existing records
// =====================================

router.post("/classes", createClass);
router.get("/schools/:schoolId/classes", getSchoolClasses);
router.put("/classes/:id", updateClass);
router.patch("/classes/:id/status", updateClassStatus);

// =====================================
// GLOBAL CLASS MASTER APIs
// =====================================

router.post("/global-classes", createGlobalClass);
router.get("/global-classes", getGlobalClasses);
router.put("/global-classes/:id", updateGlobalClass);
router.patch(
  "/global-classes/:id/status",
  updateGlobalClassStatus
);

// =====================================
// SECTION MASTER DATA MANAGEMENT
// =====================================

router.post("/sections", createSchoolSection);
router.get("/schools/:schoolId/sections", getSchoolSections);
router.put("/sections/:id", updateSchoolSection);
router.patch("/sections/:id/status", updateSchoolSectionStatus);

// =====================================
// OLD SCHOOL-WISE STREAM APIs
// Preserved for existing records
// =====================================

router.post("/streams", createSchoolStream);
router.get("/schools/:schoolId/streams", getSchoolStreams);
router.put("/streams/:id", updateSchoolStream);
router.patch("/streams/:id/status", updateSchoolStreamStatus);

// =====================================
// GLOBAL STREAM MASTER APIs
// =====================================

router.post("/global-streams", createGlobalStream);
router.get("/global-streams", getGlobalStreams);
router.put("/global-streams/:id", updateGlobalStream);
router.patch(
  "/global-streams/:id/status",
  updateGlobalStreamStatus
);


// =====================================
// GLOBAL SECTION MASTER APIs
// =====================================

router.post("/global-sections", createGlobalSection);
router.get("/global-sections", getGlobalSections);
router.put("/global-sections/:id", updateGlobalSection);
router.patch(
  "/global-sections/:id/status",
  updateGlobalSectionStatus
);


// =====================================
// OLD SCHOOL SUBJECT APIs
// Temporarily preserved
// =====================================

router.post("/subjects", createSchoolSubject);
router.get("/schools/:schoolId/subjects", getSchoolSubjects);
router.put("/subjects/:id", updateSchoolSubject);
router.patch("/subjects/:id/status", updateSchoolSubjectStatus);

// =====================================
// GLOBAL COMMON SUBJECT APIs
// =====================================

router.post("/global-subjects", createGlobalSubject);
router.get("/global-subjects", getGlobalSubjects);
router.put("/global-subjects/:id", updateGlobalSubject);
router.patch(
  "/global-subjects/:id/status",
  updateGlobalSubjectStatus
);

// =====================================
// SCHOOL SECTION SUBJECT ASSIGNMENT
// =====================================

router.get(
  "/schools/:schoolId/classes/:classId/sections/:sectionId/subjects",
  getSchoolSectionSubjects
);

router.put(
  "/schools/:schoolId/classes/:classId/sections/:sectionId/subjects",
  updateSchoolSectionSubjects
);

// =====================================
// SHARED CURRICULUM CHAPTER MANAGEMENT
// =====================================

router.post("/chapters", createCurriculumChapter);
router.get("/chapters", getCurriculumChapters);
router.put("/chapters/:id", updateCurriculumChapter);
router.delete("/chapters/:id", deleteCurriculumChapter);
router.patch("/chapters/:id/status", updateCurriculumChapterStatus);

module.exports = router;
