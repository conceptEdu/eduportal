const mongoose = require("mongoose");
const Chapter = require("../models/Chapter");
const Subject = require("../models/Subject");

const getChapters = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const schoolId = req.schoolId;

    // Validate school
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    // Validate Subject ID
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Subject ID"
      });
    }

    // Verify Subject belongs to this school
    const subjectExists = await Subject.findOne({
      _id: subjectId,
      schoolId,
      isActive: true
    });

    if (!subjectExists) {
      return res.status(404).json({
        success: false,
        message: "Subject not found"
      });
    }

    // Fetch Chapters belonging to this school and subject
    const chapters = await Chapter.find({
      schoolId,
      subjectId,
      isActive: true
    }).sort({ chapterNumber: 1 });

    return res.status(200).json({
      success: true,
      count: chapters.length,
      data: chapters
    });

  } catch (error) {
    console.error("Chapter Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chapters"
    });
  }
};

module.exports = { getChapters };
