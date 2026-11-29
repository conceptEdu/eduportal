
const mongoose = require("mongoose");
const TeacherAssignment = require("../models/TeacherAssignment");
const User = require("../models/User");
const Class = require("../models/Class");
const Section = require("../models/Section");

// Get school ID from tenant middleware
const getSchoolId = (req) => req.schoolId;

// =====================================
// 1. CREATE TEACHER ASSIGNMENT
// =====================================

const createTeacherAssignment = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { teacherId, classId, sectionId } = req.body;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!teacherId || !classId || !sectionId) {
      return res.status(400).json({
        success: false,
        message: "Teacher, Class and Section are required"
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(teacherId) ||
      !mongoose.Types.ObjectId.isValid(classId) ||
      !mongoose.Types.ObjectId.isValid(sectionId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Teacher, Class or Section ID"
      });
    }

    // Verify Teacher belongs to this school
    const teacher = await User.findOne({
      _id: teacherId,
      schoolId,
      role: "teacher",
      isActive: true
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Active teacher not found in this school"
      });
    }

    // Verify Class belongs to this school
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

    // Verify Section belongs to this school and selected Class
    const selectedSection = await Section.findOne({
      _id: sectionId,
      schoolId,
      classId,
      isActive: true
    });

    if (!selectedSection) {
      return res.status(400).json({
        success: false,
        message: "Invalid section for selected class"
      });
    }

    // Check existing assignment within this school
    const existing = await TeacherAssignment.findOne({
      schoolId,
      teacherId,
      classId,
      sectionId
    });

    if (existing) {
      if (existing.isActive) {
        return res.status(409).json({
          success: false,
          message: "This assignment already exists"
        });
      }

      // Reactivate previous assignment
      existing.isActive = true;
      await existing.save();

      return res.status(200).json({
        success: true,
        message: "Previous assignment reactivated",
        data: existing
      });
    }

    // Create assignment
    const assignment = await TeacherAssignment.create({
      schoolId,
      teacherId,
      classId,
      sectionId,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Teacher assigned successfully",
      data: assignment
    });

  } catch (error) {
    console.error("Teacher Assignment Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Assignment already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to assign teacher"
    });
  }
};


// =====================================
// 2. GET ALL TEACHER ASSIGNMENTS
// =====================================

const getTeacherAssignments = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    const assignments = await TeacherAssignment.find({
      schoolId
    })
      .populate({
        path: "teacherId",
        select: "name email role",
        match: { schoolId }
      })
      .populate({
        path: "classId",
        select: "name classNumber",
        match: { schoolId }
      })
      .populate({
        path: "sectionId",
        select: "name",
        match: { schoolId }
      })
      .sort({ createdAt: -1 })
      .lean();

    // Exclude records whose related documents do not belong to this school
    const validAssignments = assignments.filter(
      (assignment) =>
        assignment.teacherId &&
        assignment.classId &&
        assignment.sectionId
    );

    return res.status(200).json({
      success: true,
      count: validAssignments.length,
      data: validAssignments
    });

  } catch (error) {
    console.error("Get Teacher Assignments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch teacher assignments"
    });
  }
};


// =====================================
// 3. DEACTIVATE TEACHER ASSIGNMENT
// =====================================

const deactivateTeacherAssignment = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { id } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    const assignment = await TeacherAssignment.findOneAndUpdate(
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

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Active teacher assignment not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teacher assignment deactivated",
      data: assignment
    });

  } catch (error) {
    console.error("Deactivate Assignment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate assignment"
    });
  }
};


module.exports = {
  createTeacherAssignment,
  getTeacherAssignments,
  deactivateTeacherAssignment
};
