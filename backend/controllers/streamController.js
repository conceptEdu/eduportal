
const mongoose = require("mongoose");
const Stream = require("../models/Stream");
const Class = require("../models/Class");
const School = require("../models/School");

// =====================================
// COMMON HELPERS
// =====================================

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

const findActiveSchool = async (schoolId) => {
  if (!validId(schoolId)) return null;

  return School.findOne({
    _id: schoolId,
    isActive: true
  });
};

const validStreamName = (name) => {
  const allowed = ["Arts", "Commerce", "Science"];
  const normalized = String(name || "").trim();

  return allowed.includes(normalized) ? normalized : null;
};

// =====================================
// SCHOOL PORTAL: GET STREAMS
// =====================================

const getStreams = async (req, res) => {
  try {
    const { classId } = req.params;
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!validId(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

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

// =====================================
// SUPER ADMIN: CREATE STREAM
// =====================================

const createSchoolStream = async (req, res) => {
  try {
    const { schoolId, classId, name } = req.body;

    const normalizedName = validStreamName(name);

    if (!schoolId || !classId || !normalizedName) {
      return res.status(400).json({
        success: false,
        message: "School, Class and valid Stream name are required"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    if (!validId(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    const selectedClass = await Class.findOne({
      _id: classId,
      schoolId,
      isActive: true
    });

    if (!selectedClass) {
      return res.status(404).json({
        success: false,
        message: "Active class not found in selected school"
      });
    }

    if (!selectedClass.hasStreams) {
      return res.status(400).json({
        success: false,
        message: "Streams are not enabled for this class"
      });
    }

    const stream = await Stream.create({
      schoolId,
      classId,
      name: normalizedName,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Stream created successfully",
      data: stream
    });

  } catch (error) {
    console.error("Create School Stream Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Stream already exists in this class"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create stream"
    });
  }
};

// =====================================
// SUPER ADMIN: GET SCHOOL STREAMS
// =====================================

const getSchoolStreams = async (req, res) => {
  try {
    const { schoolId } = req.params;

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    const filter = { schoolId };

    if (req.query.classId) {
      if (!validId(req.query.classId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class ID"
        });
      }

      filter.classId = req.query.classId;
    }

    const streams = await Stream.find(filter)
      .populate({
        path: "classId",
        select: "name classNumber hasStreams",
        match: { schoolId }
      })
      .sort({ name: 1 })
      .lean();

    const data = streams.filter(
      (item) => item.classId !== null
    );

    return res.status(200).json({
      success: true,
      count: data.length,
      data
    });

  } catch (error) {
    console.error("Get School Streams Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch school streams"
    });
  }
};

// =====================================
// SUPER ADMIN: UPDATE STREAM
// =====================================

const updateSchoolStream = async (req, res) => {
  try {
    const { id } = req.params;
    const { schoolId, name } = req.body;

    const normalizedName = validStreamName(name);

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Stream ID"
      });
    }

    if (!schoolId || !normalizedName) {
      return res.status(400).json({
        success: false,
        message: "School ID and valid Stream name are required"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    const stream = await Stream.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { name: normalizedName } },
      { new: true, runValidators: true }
    );

    if (!stream) {
      return res.status(404).json({
        success: false,
        message: "Stream not found in selected school"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Stream updated successfully",
      data: stream
    });

  } catch (error) {
    console.error("Update School Stream Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Stream already exists in this class"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update stream"
    });
  }
};

// =====================================
// SUPER ADMIN: ACTIVATE / DEACTIVATE
// =====================================

const updateSchoolStreamStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { schoolId, isActive } = req.body;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Stream ID"
      });
    }

    if (!schoolId || typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "School ID and valid status are required"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    const stream = await Stream.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!stream) {
      return res.status(404).json({
        success: false,
        message: "Stream not found in selected school"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Stream activated successfully"
        : "Stream deactivated successfully",
      data: stream
    });

  } catch (error) {
    console.error("Update School Stream Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update stream status"
    });
  }
};

module.exports = {
  getStreams,
  createSchoolStream,
  getSchoolStreams,
  updateSchoolStream,
  updateSchoolStreamStatus
};
