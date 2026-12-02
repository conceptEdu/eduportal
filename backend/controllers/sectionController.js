
const mongoose = require("mongoose");
const Section = require("../models/Section");
const Class = require("../models/Class");
const School = require("../models/School");

// =====================================
// COMMON VALIDATION
// =====================================

const getSchoolId = (req) => {
  if (!req.schoolId) {
    throw new Error("School identification is required");
  }
  return req.schoolId;
};

const validateSectionName = (name) => {
  const normalizedName = String(name || "").trim().toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(normalizedName)) {
    return null;
  }

  return normalizedName;
};

const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// =====================================
// SCHOOL ADMIN FUNCTIONS
// =====================================

// 1. CREATE SECTION
const createSection = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { name, classId } = req.body;

    const normalizedName = validateSectionName(name);

    if (!normalizedName || !classId) {
      return res.status(400).json({
        success: false,
        message: "Valid section name and Class are required"
      });
    }

    if (!validateObjectId(classId)) {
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
        message: "Active class not found in this school"
      });
    }

    const section = await Section.create({
      schoolId,
      classId: selectedClass._id,
      name: normalizedName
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
        message: "Section already exists in this class"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create section"
    });
  }
};

// 2. GET ACTIVE SECTIONS
const getSections = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    const filter = {
      schoolId,
      isActive: true
    };

    if (req.query.classId) {
      if (!validateObjectId(req.query.classId)) {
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

    const data = sections.filter(
      (section) => section.classId !== null
    );

    return res.status(200).json({
      success: true,
      count: data.length,
      data
    });

  } catch (error) {
    console.error("Get Sections Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch sections"
    });
  }
};

// 3. DEACTIVATE SECTION
const deactivateSection = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID"
      });
    }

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

// =====================================
// SUPER ADMIN FUNCTIONS
// =====================================

// COMMON: Verify active school
const findActiveSchool = async (schoolId) => {
  if (!validateObjectId(schoolId)) {
    return null;
  }

  return School.findOne({
    _id: schoolId,
    isActive: true
  });
};

// 4. CREATE SECTION FOR SELECTED SCHOOL
const createSchoolSection = async (req, res) => {
  try {
    const { schoolId, classId, name } = req.body;

    const normalizedName = validateSectionName(name);

    if (!schoolId || !classId || !normalizedName) {
      return res.status(400).json({
        success: false,
        message: "School, Class and valid Section name are required"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    if (!validateObjectId(classId)) {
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

    const section = await Section.create({
      schoolId,
      classId,
      name: normalizedName,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Section created successfully",
      data: section
    });

  } catch (error) {
    console.error("Super Admin Create Section Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Section already exists in this class"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create section"
    });
  }
};

// 5. GET ALL SECTIONS OF SELECTED SCHOOL
const getSchoolSections = async (req, res) => {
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
      if (!validateObjectId(req.query.classId)) {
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
      .sort({ classId: 1, name: 1 })
      .lean();

    const data = sections.filter(
      (section) => section.classId !== null
    );

    return res.status(200).json({
      success: true,
      count: data.length,
      data
    });

  } catch (error) {
    console.error("Get School Sections Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch school sections"
    });
  }
};

// 6. UPDATE SECTION NAME
const updateSchoolSection = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, schoolId } = req.body;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID"
      });
    }

    const normalizedName = validateSectionName(name);

    if (!schoolId || !normalizedName) {
      return res.status(400).json({
        success: false,
        message: "School ID and valid Section name are required"
      });
    }

    const school = await findActiveSchool(schoolId);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    const section = await Section.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { name: normalizedName } },
      { new: true, runValidators: true }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found in selected school"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Section updated successfully",
      data: section
    });

  } catch (error) {
    console.error("Update School Section Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Section name already exists in this class"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update section"
    });
  }
};

// 7. ACTIVATE / DEACTIVATE SECTION
const updateSchoolSectionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { schoolId, isActive } = req.body;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID"
      });
    }

    if (typeof isActive !== "boolean" || !schoolId) {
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

    const section = await Section.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found in selected school"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Section activated successfully"
        : "Section deactivated successfully",
      data: section
    });

  } catch (error) {
    console.error("Update School Section Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update section status"
    });
  }
};

module.exports = {
  // School Admin
  createSection,
  getSections,
  deactivateSection,

  // Super Admin
  createSchoolSection,
  getSchoolSections,
  updateSchoolSection,
  updateSchoolSectionStatus
};
