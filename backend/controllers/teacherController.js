
const User = require("../models/User");
const TeacherAssignment = require("../models/TeacherAssignment");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// ========================================
// VIEW TEACHERS - SCHOOL WISE PAGINATION
// ========================================

const getTeachers = async (req, res) => {
  try {
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {
      schoolId,
      role: "teacher",
      isActive: true
    };

    const [teachers, total] = await Promise.all([
      User.find(filter)
        .select("name email role isActive createdAt")
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      data: teachers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error("Get Teachers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch teachers"
    });
  }
};

// ========================================
// UPDATE TEACHER
// ========================================

const updateTeacher = async (req, res) => {
  try {
    const schoolId = req.schoolId;
    const { teacherId } = req.params;

    const { name, email, password } = req.body || {};

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher ID"
      });
    }

    if (
      name === undefined &&
      email === undefined &&
      password === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required for update"
      });
    }

    const teacher = await User.findOne({
      _id: teacherId,
      schoolId,
      role: "teacher",
      isActive: true
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Active teacher not found"
      });
    }

    // Validate and update name.
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Name must contain 2 to 100 characters"
        });
      }

      teacher.name = name.trim();
    }

    // Validate and update email.
    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address"
        });
      }

      teacher.email = email.trim().toLowerCase();
    }

    // Validate and update password.
    if (password !== undefined) {
      if (
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128
      ) {
        return res.status(400).json({
          success: false,
          message: "Password must contain 12 to 128 characters"
        });
      }

      teacher.password = await bcrypt.hash(password, 12);
    }

    await teacher.save();

    return res.status(200).json({
      success: true,
      message: "Teacher updated successfully",
      data: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role,
        isActive: teacher.isActive
      }
    });

  } catch (error) {
    console.error("Update Teacher Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered in this school"
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher information"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update teacher"
    });
  }
};

// ========================================
// DEACTIVATE TEACHER AND ASSIGNMENTS
// ========================================

const deleteTeacher = async (req, res) => {
  let session = null;

  try {
    const schoolId = req.schoolId;
    const { teacherId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher ID"
      });
    }

    session = await mongoose.startSession();

    let deactivatedTeacher = null;
    let deactivatedAssignments = 0;

    await session.withTransaction(async () => {

      // Deactivate only an active teacher
      deactivatedTeacher = await User.findOneAndUpdate(
        {
          _id: teacherId,
          schoolId,
          role: "teacher",
          isActive: true
        },
        {
          $set: {
            isActive: false
          }
        },
        {
          new: true,
          session
        }
      ).select("name email role isActive");

      if (!deactivatedTeacher) {
        const error = new Error("Active teacher not found");
        error.statusCode = 404;
        throw error;
      }

      // Deactivate all active assignments of this teacher
      const assignmentResult = await TeacherAssignment.updateMany(
        {
          schoolId,
          teacherId: deactivatedTeacher._id,
          isActive: true
        },
        {
          $set: {
            isActive: false
          }
        },
        {
          session
        }
      );

      deactivatedAssignments = assignmentResult.modifiedCount;
    });

    return res.status(200).json({
      success: true,
      message: "Teacher and active assignments deactivated successfully",
      data: {
        teacher: deactivatedTeacher,
        deactivatedAssignments
      }
    });

  } catch (error) {
    console.error("Delete Teacher Error:", error);

    if (error.statusCode === 404) {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate teacher and assignments"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  getTeachers,
  updateTeacher,
  deleteTeacher
};
