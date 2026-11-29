const mongoose = require("mongoose");
const Stream = require("../models/Stream");
const Class = require("../models/Class");

const getStreams = async (req, res) => {
  try {
    const { classId } = req.params;
    const schoolId = req.schoolId;

    // Validate school
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    // Validate class ID
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    // Check class belongs to this school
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

    // Fetch streams only for this school and class
    const streams = await Stream.find({
      schoolId,
      classId,
      isActive: true
    }).sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: streams.length,
      data: streams
    });

  } catch (error) {
    console.error("Stream Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch streams"
    });
  }
};

module.exports = { getStreams };
