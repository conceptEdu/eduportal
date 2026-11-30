
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// View Teachers - school-wise, pagination
const getTeachers = async (req, res) => {
  try {
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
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

// Update Teacher
const updateTeacher = async (req, res) => {
  try {
    const schoolId = req.schoolId;
    const { teacherId } = req.params;
    const { name, email, password } = req.body;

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

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must have at least 2 characters"
        });
      }

      teacher.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address"
        });
      }

      teacher.email = email.trim().toLowerCase();
    }

    if (password !== undefined) {
      if (typeof password !== "string" || password.length < 12) {
        return res.status(400).json({
          success: false,
          message: "Password must have at least 12 characters"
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

    return res.status(500).json({
      success: false,
      message: "Unable to update teacher"
    });
  }
};

// Delete Teacher - soft delete
const deleteTeacher = async (req, res) => {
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

    const teacher = await User.findOneAndUpdate(
      {
        _id: teacherId,
        schoolId,
        role: "teacher",
        isActive: true
      },
      {
        $set: { isActive: false }
      },
      { new: true }
    ).select("name email role isActive");

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Active teacher not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teacher deactivated successfully",
      data: teacher
    });
  } catch (error) {
    console.error("Delete Teacher Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete teacher"
    });
  }
};

module.exports = {
  getTeachers,
  updateTeacher,
  deleteTeacher
};
