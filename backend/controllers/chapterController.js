
const mongoose = require("mongoose");

const Chapter = require("../models/Chapter");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Stream = require("../models/Stream");

const getChapters = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const schoolId = req.schoolId;

    // Validate School
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification is required"
      });
    }

    // Validate Subject ID
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Subject ID"
      });
    }

    // Find active school subject
    const subject = await Subject.findOne({
      _id: subjectId,
      schoolId,
      isActive: true
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found"
      });
    }

    // Find Class
    const classInfo = await Class.findOne({
      _id: subject.classId,
      schoolId,
      isActive: true
    });

    if (!classInfo) {
      return res.status(404).json({
        success: false,
        message: "Class not found"
      });
    }

    // Find Stream when applicable
    let streamName = null;

    if (classInfo.hasStreams) {
      if (!subject.streamId) {
        return res.status(400).json({
          success: false,
          message: "Subject Stream is missing"
        });
      }

      const streamInfo = await Stream.findOne({
        _id: subject.streamId,
        schoolId,
        classId: subject.classId,
        isActive: true
      });

      if (!streamInfo) {
        return res.status(404).json({
          success: false,
          message: "Stream not found"
        });
      }

      streamName = streamInfo.name;
    }

    // Shared Jharkhand JAC Curriculum
    const curriculumFilter = {
      state: "Jharkhand",
      board: "JAC",
      academicSession:
        process.env.CURRICULUM_SESSION || "2026-27",
      classNumber: classInfo.classNumber,
      stream: streamName,
      subjectKey: String(subject.key || "").trim().toUpperCase(),
      isActive: true
    };

    if (!curriculumFilter.subjectKey) {
      return res.status(400).json({
        success: false,
        message: "Subject Key is missing"
      });
    }

    // Fetch shared chapters
    const chapters = await Chapter.find(curriculumFilter)
      .sort({ chapterNumber: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "JAC Chapters fetched successfully",
      count: chapters.length,
      curriculum: {
        state: curriculumFilter.state,
        board: curriculumFilter.board,
        academicSession: curriculumFilter.academicSession,
        classNumber: curriculumFilter.classNumber,
        stream: curriculumFilter.stream,
        subjectKey: curriculumFilter.subjectKey
      },
      data: chapters
    });

  } catch (error) {
    console.error("Shared Chapter Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch curriculum chapters"
    });
  }
};

module.exports = {
  getChapters
};
