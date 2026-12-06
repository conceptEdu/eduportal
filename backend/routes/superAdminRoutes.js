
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
  createCurriculumChapter,
  getCurriculumChapters,
  updateCurriculumChapter,
  deleteCurriculumChapter,
  updateCurriculumChapterStatus
} = require("../controllers/curriculumChapterController");

const {
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// Super Admin Login
router.post("/login", loginSuperAdmin);

// All routes below require Super Admin authentication
router.use(protectSuperAdmin);

// Super Admin Management
router.post("/create", createSuperAdmin);

// School Management
router.post("/schools", createSchool);
router.get("/schools", getSchools);
router.put("/schools/:id", updateSchool);
router.delete("/schools/:id", deleteSchool);
router.patch("/schools/:id/activate", activateSchool);

// School Admin Management
router.post("/school-admins", createSchoolAdmin);
router.get("/school-admins", getSchoolAdmins);
router.put("/school-admins/:id", updateSchoolAdmin);
router.patch("/school-admins/:id/status", updateSchoolAdminStatus);

// Class Master Data Management
router.post("/classes", createClass);
router.get("/schools/:schoolId/classes", getSchoolClasses);
router.put("/classes/:id", updateClass);
router.patch("/classes/:id/status", updateClassStatus);

// Section Master Data Management
router.post("/sections", createSchoolSection);
router.get("/schools/:schoolId/sections", getSchoolSections);
router.put("/sections/:id", updateSchoolSection);
router.patch("/sections/:id/status", updateSchoolSectionStatus);

// Stream Master Data Management
router.post("/streams", createSchoolStream);
router.get("/schools/:schoolId/streams", getSchoolStreams);
router.put("/streams/:id", updateSchoolStream);
router.patch("/streams/:id/status", updateSchoolStreamStatus);

// OLD School Subject APIs - temporarily preserved
router.post("/subjects", createSchoolSubject);
router.get("/schools/:schoolId/subjects", getSchoolSubjects);
router.put("/subjects/:id", updateSchoolSubject);
router.patch("/subjects/:id/status", updateSchoolSubjectStatus);

// NEW Global Common Subject APIs
router.post("/global-subjects", createGlobalSubject);
router.get("/global-subjects", getGlobalSubjects);
router.put("/global-subjects/:id", updateGlobalSubject);
router.patch(
  "/global-subjects/:id/status",
  updateGlobalSubjectStatus
);

// Shared Curriculum Chapter Management
router.post("/chapters", createCurriculumChapter);
router.get("/chapters", getCurriculumChapters);
router.put("/chapters/:id", updateCurriculumChapter);
router.delete("/chapters/:id", deleteCurriculumChapter);
router.patch("/chapters/:id/status", updateCurriculumChapterStatus);

module.exports = router;
