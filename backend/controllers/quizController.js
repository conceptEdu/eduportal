
const mongoose = require("mongoose");
const Question = require("../models/Question");
const Chapter = require("../models/Chapter");

// GET /api/quiz/:chapterId
const getQuiz = async (req, res) => {
  try {
    const schoolId = req.schoolId;
    const { chapterId } = req.params;

    // Validate School
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    // Validate Chapter ID
    if (!mongoose.isValidObjectId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    // Verify Chapter belongs to current school
    const chapter = await Chapter.findOne({
      _id: chapterId,
      schoolId,
      isActive: true
    });

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter नहीं मिला"
      });
    }

    // Fetch only this school's published questions
    const questions = await Question.find({
      schoolId,
      chapterId,
      isPublished: true
    })
      .select("question options difficulty")
      .lean();

    return res.status(200).json({
      success: true,
      count: questions.length,
      data: questions
    });

  } catch (error) {
    console.error("Get Quiz Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Quiz प्राप्त नहीं हो सका"
    });
  }
};

module.exports = { getQuiz };
