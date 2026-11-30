
const express = require("express");
const router = express.Router();

const {
  loginSuperAdmin,
  createSuperAdmin
} = require("../controllers/superAdminController");

const {
  protectSuperAdmin
} = require("../middlewares/superAdminMiddleware");

// Super Admin Login - Public
router.post("/login", loginSuperAdmin);

// Create Another Super Admin - Protected
router.post(
  "/create",
  protectSuperAdmin,
  createSuperAdmin
);

module.exports = router;
