
const mongoose = require("mongoose");

const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Stream = require("../models/Stream");
const School = require("../models/School");

// Common validation helpers
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getDuplicateMessage = (error) => {
  if (error.code === 11000) {
    return "इस Class और Stream में यह Subject पहले से मौजूद है।";
  }

  return null;
};

// Check active school
const findActiveSchool = async (schoolId) => {
  if (!isValidId(schoolId)) return null;

  return School.findOne({
    _id: schoolId,
    isActive: true
  });
};

// Validate Class and Stream relationship
const validateClassAndStream = async (
  schoolId,
  classId,
  streamId
) => {
  if (!isValidId(classId)) {
    return {
      valid: false,
      message: "Invalid Class ID"
    };
  }

  const classExists = await Class.findOne({
    _id: classId,
    schoolId,
    isActive: true
  });

  if (!classExists) {
    return {
      valid: false,
      message: "Active Class not found"
    };
  }

  if (classExists.hasStreams) {
    if (!streamId || !isValidId(streamId)) {
      return {
        valid: false,
        message: "Stream is required for this Class"
      };
    }

    const streamExists = await Stream.findOne({
      _id: streamId,
      schoolId,
      classId,
      isActive: true
    });

    if (!streamExists) {
      return {
        valid: false,
        message: "Active Stream not found for this Class"
      };
    }
  } else if (streamId) {
    return {
      valid: false,
      message: "Stream is not allowed for this Class"
    };
  }

  return {
    valid: true,
    classExists
  };
};

// GET: किसी Class के Subjects (School Portal)
const getSubjects = async (req, res) => {
  try {
    const { classId } = req.params;
    const { streamId } = req.query;
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(classId)) {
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

    const filter = {
      schoolId,
      classId,
      isActive: true
    };

    if (streamId) {
      if (!mongoose.Types.ObjectId.isValid(streamId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Stream ID"
        });
      }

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

// SUPER ADMIN: Create Subject
const createSchoolSubject = async (req, res) => {
  try {
    const {
      schoolId,
      classId,
      streamId,
      name,
      key,
      icon,
      description
    } = req.body;

    if (!schoolId || !classId || !name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "School, Class और Subject Name अनिवार्य हैं।"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active School not found"
      });
    }

    const validation = await validateClassAndStream(
      schoolId,
      classId,
      streamId
    );

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message
      });
    }

    const subject = await Subject.create({
      schoolId,
      classId,
      streamId: streamId || null,
      name: name.trim(),
      key: key?.trim() || null,
      icon: icon?.trim() || "",
      description: description?.trim() || "",
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Subject successfully created.",
      data: subject
    });

  } catch (error) {
    console.error("Create Subject Error:", error);

    const duplicateMessage = getDuplicateMessage(error);

    if (duplicateMessage) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create Subject"
    });
  }
};

// SUPER ADMIN: Get School Subjects
const getSchoolSubjects = async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { classId, streamId } = req.query;

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active School not found"
      });
    }

    const filter = { schoolId };

    if (classId) {
      if (!isValidId(classId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class ID"
        });
      }

      filter.classId = classId;
    }

    if (streamId) {
      if (!isValidId(streamId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Stream ID"
        });
      }

      filter.streamId = streamId;
    }

    const subjects = await Subject.find(filter)
      .populate("classId", "name classNumber")
      .populate("streamId", "name")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });

  } catch (error) {
    console.error("Get School Subjects Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch School Subjects"
    });
  }
};

// SUPER ADMIN: Update Subject
const updateSchoolSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      schoolId,
      name,
      key,
      icon,
      description
    } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Subject ID"
      });
    }

    if (!schoolId || !name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "School ID और Subject Name अनिवार्य हैं।"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active School not found"
      });
    }

    const subject = await Subject.findOne({
      _id: id,
      schoolId
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found"
      });
    }

    subject.name = name.trim();
    subject.key = key?.trim() || null;
    subject.icon = icon?.trim() || "";
    subject.description = description?.trim() || "";

    await subject.save();

    return res.status(200).json({
      success: true,
      message: "Subject successfully updated.",
      data: subject
    });

  } catch (error) {
    console.error("Update Subject Error:", error);

    const duplicateMessage = getDuplicateMessage(error);

    if (duplicateMessage) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update Subject"
    });
  }
};

// SUPER ADMIN: Activate / Deactivate Subject
const updateSchoolSubjectStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { schoolId, isActive } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Subject ID"
      });
    }

    if (!schoolId || typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "School ID और valid Status अनिवार्य हैं।"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active School not found"
      });
    }

    const subject = await Subject.findOneAndUpdate(
      {
        _id: id,
        schoolId
      },
      {
        $set: { isActive }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: `Subject successfully ${
        isActive ? "activated" : "deactivated"
      }.`,
      data: subject
    });

  } catch (error) {
    console.error("Update Subject Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update Subject Status"
    });
  }
};

module.exports = {
  getSubjects,
  createSchoolSubject,
  getSchoolSubjects,
  updateSchoolSubject,
  updateSchoolSubjectStatus
};
