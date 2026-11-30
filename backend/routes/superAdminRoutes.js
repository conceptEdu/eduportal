
const express = require("express");
const router = express.Router();

const {
  loginSuperAdmin,
  createSuperAdmin
} = require("../controllers/superAdminController");

const {
  createSchool
} = require("../controllers/schoolController");

const {
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// Super Admin Login
router.post("/login", loginSuperAdmin);

// Create Super Admin
router.post(
  "/create",
  protectSuperAdmin,
  createSuperAdmin
);

// Add New School
router.post(
  "/schools",
  protectSuperAdmin,
  createSchool
);

module.exports = router;
