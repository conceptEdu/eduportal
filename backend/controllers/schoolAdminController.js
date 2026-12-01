
const User = require("../models/User");
const School = require("../models/School");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// 1. Create School Admin
const createSchoolAdmin = async (req, res) => {
  try {
    const { schoolId, name, email, password } = req.body;

    if (!schoolId || !name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "School, name, email and password are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID"
      });
    }

    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must have at least 2 characters"
      });
    }

    if (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address"
      });
    }

    if (typeof password !== "string" || password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Password must have at least 12 characters"
      });
    }

    const school = await School.findOne({
      _id: schoolId,
      isActive: true
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "Active school not found"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      schoolId,
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered in this school"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      schoolId,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "School Admin created successfully",
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        schoolId: admin.schoolId,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    console.error("Create School Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered in this school"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create School Admin"
    });
  }
};

// 2. View School Admins
const getSchoolAdmins = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {
      role: "admin"
    };

    if (req.query.schoolId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.schoolId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid school ID"
        });
      }

      filter.schoolId = req.query.schoolId;
    }

    const [admins, total] = await Promise.all([
      User.find(filter)
        .select("name email role schoolId isActive createdAt")
        .populate("schoolId", "name slug domain")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      data: admins,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get School Admins Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch School Admins"
    });
  }
};

// 3. Update School Admin
const updateSchoolAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Admin ID"
      });
    }

    const admin = await User.findOne({
      _id: id,
      role: "admin"
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "School Admin not found"
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must have at least 2 characters"
        });
      }

      admin.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address"
        });
      }

      admin.email = email.trim().toLowerCase();
    }

    if (password !== undefined) {
      if (typeof password !== "string" || password.length < 12) {
        return res.status(400).json({
          success: false,
          message: "Password must have at least 12 characters"
        });
      }

      admin.password = await bcrypt.hash(password, 12);
    }

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "School Admin updated successfully",
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        schoolId: admin.schoolId,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    console.error("Update School Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered in this school"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update School Admin"
    });
  }
};

// 4. Activate / Deactivate School Admin
const updateSchoolAdminStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Admin ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false"
      });
    }

    const admin = await User.findOneAndUpdate(
      {
        _id: id,
        role: "admin"
      },
      {
        $set: { isActive }
      },
      { new: true }
    ).select("name email role schoolId isActive");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "School Admin not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "School Admin activated successfully"
        : "School Admin deactivated successfully",
      data: admin
    });
  } catch (error) {
    console.error("Update School Admin Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update School Admin status"
    });
  }
};

module.exports = {
  createSchoolAdmin,
  getSchoolAdmins,
  updateSchoolAdmin,
  updateSchoolAdminStatus
};
