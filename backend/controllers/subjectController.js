const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Stream = require("../models/Stream");

// GET: किसी Class के Subjects
const getSubjects = async (req, res) => {
  try {
    const { classId } = req.params;
    const { streamId } = req.query;
    const schoolId = req.schoolId;

    // Validate school
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    // Validate Class ID
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    // Verify Class belongs to this school
    const classExists = await Class.findOne({
      _id: classId,
      schoolId,
      isActive: true
    });

    if (!classExists) {
      return res.status(404).json({
        success: false,
        message: "Class not found"
      });
    }

    const filter = {
      schoolId,
      classId,
      isActive: true
    };

    // Validate Stream ID when provided
    if (streamId) {
      if (!mongoose.Types.ObjectId.isValid(streamId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Stream ID"
        });
      }

      // Verify Stream belongs to this school and class
      const streamExists = await Stream.findOne({
        _id: streamId,
        schoolId,
        classId,
        isActive: true
      });

      if (!streamExists) {
        return res.status(404).json({
          success: false,
          message: "Stream not found"
        });
      }

      filter.streamId = streamId;
    } else if (classExists.hasStreams) {
      // Stream-based classes must specify a stream
      return res.status(400).json({
        success: false,
        message: "Stream ID is required for this class"
      });
    }

    const subjects = await Subject.find(filter)
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });

  } catch (error) {
    console.error("Subject Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch subjects"
    });
  }
};

module.exports = { getSubjects };
