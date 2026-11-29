
const mongoose = require("mongoose");
const Section = require("../models/Section");
const Class = require("../models/Class");

// =====================================
// SCHOOL VALIDATION
// =====================================

const getSchoolId = (req) => {
  if (!req.schoolId) {
    throw new Error("School identification is required");
  }

  return req.schoolId;
};

// =====================================
// 1. CREATE SECTION
// =====================================

const createSection = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { name, classId } = req.body;

    if (!name || !classId) {
      return res.status(400).json({
        success: false,
        message: "Section name and Class are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Class ID"
      });
    }

    const normalizedName = String(name)
      .trim()
      .toUpperCase();

    if (!/^[A-Z0-9]{1,10}$/.test(normalizedName)) {
      return res.status(400).json({
        success: false,
        message: "Invalid section name"
      });
    }

    // Verify class belongs to current school
    const selectedClass = await Class.findOne({
      _id: classId,
      schoolId,
      isActive: true
    });

    if (!selectedClass) {
      return res.status(404).json({
        success: false,
        message: "Active class not found in this school"
      });
    }

    // Check duplicate within current school
    const existing = await Section.findOne({
      schoolId,
      name: normalizedName,
      classId: selectedClass._id
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Section already exists in this class"
      });
    }

    // Create school-specific section
    const section = await Section.create({
      schoolId,
      name: normalizedName,
      classId: selectedClass._id,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Section created successfully",
      data: section
    });

  } catch (error) {
    console.error("Create Section Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Section already exists in this school"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create section"
    });
  }
};

// =====================================
// 2. GET SECTIONS
// =====================================

const getSections = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    const filter = {
      schoolId,
      isActive: true
    };

    if (req.query.classId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.classId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class ID"
        });
      }

      filter.classId = req.query.classId;
    }

    const sections = await Section.find(filter)
      .populate({
        path: "classId",
        select: "name classNumber",
        match: { schoolId }
      })
      .sort({ name: 1 })
      .lean();

    // Exclude sections whose referenced class does not belong
    // to the current school
    const filteredSections = sections.filter(
      (section) => section.classId !== null
    );

    return res.status(200).json({
      success: true,
      count: filteredSections.length,
      data: filteredSections
    });

  } catch (error) {
    console.error("Get Sections Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch sections"
    });
  }
};

// =====================================
// 3. DEACTIVATE SECTION
// =====================================

const deactivateSection = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID"
      });
    }

    // Update only section belonging to current school
    const section = await Section.findOneAndUpdate(
      {
        _id: id,
        schoolId,
        isActive: true
      },
      {
        $set: { isActive: false }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found in this school"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Section deactivated successfully",
      data: section
    });

  } catch (error) {
    console.error("Deactivate Section Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate section"
    });
  }
};

module.exports = {
  createSection,
  getSections,
  deactivateSection
};
