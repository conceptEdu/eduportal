
const mongoose = require("mongoose");
const Result = require("../models/Result");

// GET: Logged-in student's quiz history
const getMyResults = async (req, res) => {
  try {
    const schoolId = req.schoolId;
    const studentId = req.user.userId;

    if (!schoolId || !studentId) {
      return res.status(400).json({
        success: false,
        message: "School or student information missing"
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {
      schoolId,
      studentId
    };

    if (req.query.chapterId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.chapterId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid chapter ID"
        });
      }

      filter.chapterId = req.query.chapterId;
    }

    const totalResults = await Result.countDocuments(filter);

    const results = await Result.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      message: "Quiz history fetched successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalResults / limit),
        totalResults,
        limit,
        hasNextPage: page * limit < totalResults,
        hasPreviousPage: page > 1
      },
      results
    });
  } catch (error) {
    console.error("Get My Results Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch quiz history"
    });
  }
};

// GET: One result belonging to the logged-in student
const getMyResultById = async (req, res) => {
  try {
    const { resultId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(resultId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid result ID"
      });
    }

    const result = await Result.findOne({
      _id: resultId,
      schoolId: req.schoolId,
      studentId: req.user.userId
    }).lean();

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Quiz result not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz result fetched successfully",
      result
    });
  } catch (error) {
    console.error("Get My Result Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch quiz result"
    });
  }
};

module.exports = {
  getMyResults,
  getMyResultById
};
