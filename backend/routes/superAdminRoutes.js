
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
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// Super Admin Login
router.post("/login", loginSuperAdmin);

// Protected Routes
router.use(protectSuperAdmin);

// Super Admin Management
router.post("/create", createSuperAdmin);

// School Management
router.post("/schools", createSchool);
router.get("/schools", getSchools);
router.put("/schools/:id", updateSchool);
router.delete("/schools/:id", deleteSchool);

// Activate Deactivated School
router.patch("/schools/:id/activate", activateSchool);

module.exports = router;
