
const mongoose = require("mongoose");
const Class = require("../models/Class");
const School = require("../models/School");

// Helper: Validate MongoDB ObjectId
const isValidId = (id) => mongoose.isValidObjectId(id);

// Helper: Validate School
const findActiveSchool = async (schoolId) => {
  if (!isValidId(schoolId)) {
    return null;
  }

  return School.findOne({
    _id: schoolId,
    isActive: true
  });
};

// GET /api/classes
// School Admin: Get active classes of current school
const getClasses = async (req, res) => {
  try {
    if (!req.schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification is required"
      });
    }

    const classes = await Class.find({
      schoolId: req.schoolId,
      isActive: true
    })
      .sort({ classNumber: 1 })
      .select("classNumber name hasStreams");

    return res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });

  } catch (error) {
    console.error("Get Classes Error:", error);

    return res.status(500).json({
      success: false,
      message: "Classes प्राप्त नहीं हो सकीं"
    });
  }
};

// POST /api/super-admin/classes
// Super Admin: Create Class
const createClass = async (req, res) => {
  try {
    const {
      schoolId,
      classNumber,
      name,
      hasStreams = false
    } = req.body;

    if (!schoolId || !classNumber || !name) {
      return res.status(400).json({
        success: false,
        message: "School, Class Number और Class Name अनिवार्य हैं"
      });
    }

    if (!isValidId(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid School ID"
      });
    }

    const number = Number(classNumber);

    if (
      !Number.isInteger(number) ||
      number < 1 ||
      number > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Class Number 1 से 12 के बीच होना चाहिए"
      });
    }

    if (typeof name !== "string" || name.trim().length < 2 ||
        name.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: "Class Name 2 से 50 characters का होना चाहिए"
      });
    }

    if (typeof hasStreams !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "hasStreams boolean होना चाहिए"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School नहीं मिला या inactive है"
      });
    }

    const newClass = await Class.create({
      schoolId: school._id,
      classNumber: number,
      name: name.trim(),
      hasStreams,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Class सफलतापूर्वक बनाई गई",
      data: newClass
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "इस School में यह Class Number पहले से मौजूद है"
      });
    }

    console.error("Create Class Error:", error);

    return res.status(500).json({
      success: false,
      message: "Class नहीं बनाई जा सकी"
    });
  }
};

// GET /api/super-admin/schools/:schoolId/classes
// Super Admin: Get all classes including inactive
const getSchoolClasses = async (req, res) => {
  try {
    const { schoolId } = req.params;

    if (!isValidId(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid School ID"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School नहीं मिला या inactive है"
      });
    }

    const classes = await Class.find({
      schoolId: school._id
    })
      .sort({ classNumber: 1 })
      .select("classNumber name hasStreams isActive createdAt updatedAt");

    return res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });

  } catch (error) {
    console.error("Get School Classes Error:", error);

    return res.status(500).json({
      success: false,
      message: "School Classes प्राप्त नहीं हो सकीं"
    });
  }
};

// PUT /api/super-admin/classes/:id
// Super Admin: Update Class
const updateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { classNumber, name, hasStreams } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    const updateData = {};

    if (classNumber !== undefined) {
      const number = Number(classNumber);

      if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > 12
      ) {
        return res.status(400).json({
          success: false,
          message: "Class Number 1 से 12 के बीच होना चाहिए"
        });
      }

      updateData.classNumber = number;
    }

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Class Name 2 से 50 characters का होना चाहिए"
        });
      }

      updateData.name = name.trim();
    }

    if (hasStreams !== undefined) {
      if (typeof hasStreams !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "hasStreams boolean होना चाहिए"
        });
      }

      updateData.hasStreams = hasStreams;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Update करने के लिए कोई valid field नहीं दी गई"
      });
    }

    const updatedClass = await Class.findOneAndUpdate(
      { _id: id },
      { $set: updateData },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedClass) {
      return res.status(404).json({
        success: false,
        message: "Class नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Class सफलतापूर्वक Update हुई",
      data: updatedClass
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "इस School में यह Class Number पहले से मौजूद है"
      });
    }

    console.error("Update Class Error:", error);

    return res.status(500).json({
      success: false,
      message: "Class Update नहीं हो सकी"
    });
  }
};

// PATCH /api/super-admin/classes/:id/status
// Super Admin: Activate / Deactivate Class
const updateClassStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive boolean होना चाहिए"
      });
    }

    const updatedClass = await Class.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedClass) {
      return res.status(404).json({
        success: false,
        message: "Class नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Class Activate हो गई"
        : "Class Deactivate हो गई",
      data: updatedClass
    });

  } catch (error) {
    console.error("Update Class Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Class Status Update नहीं हो सका"
    });
  }
};

module.exports = {
  getClasses,
  createClass,
  getSchoolClasses,
  updateClass,
  updateClassStatus
};
