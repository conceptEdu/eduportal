
const express = require("express");
const router = express.Router();

const {
  getMyResults,
  getMyResultById
} = require("../controllers/resultController");

const { protect } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");

// All Result APIs require Student Login
router.use(protect, authorize("student"));

// Get logged-in student's quiz history
router.get("/my-results", getMyResults);

// Get one specific result of logged-in student
router.get("/my-results/:resultId", getMyResultById);

module.exports = router;
