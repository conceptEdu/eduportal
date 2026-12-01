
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

module.exports = router;
