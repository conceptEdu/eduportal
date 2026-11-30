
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
  deleteSchool
} = require("../controllers/schoolController");

const {
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// Super Admin Login
router.post("/login", loginSuperAdmin);

// All routes below require Super Admin authentication.
router.use(protectSuperAdmin);

// Super Admin Management
router.post("/create", createSuperAdmin);

// School Management
router.post("/schools", createSchool);
router.get("/schools", getSchools);
router.put("/schools/:id", updateSchool);
router.delete("/schools/:id", deleteSchool);

module.exports = router;
