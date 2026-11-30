
const SuperAdmin = require("../models/SuperAdmin");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Super Admin Login
const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const jwtSecret = process.env.SUPER_ADMIN_JWT_SECRET;

    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "Super Admin JWT Secret is not configured"
      });
    }

    const superAdmin = await SuperAdmin.findOne({
      email: email.trim().toLowerCase(),
      role: "superadmin",
      isActive: true
    }).select("+password");

    if (!superAdmin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      superAdmin.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        userId: superAdmin._id.toString(),
        role: "superadmin",
        tokenType: "superadmin"
      },
      jwtSecret,
      { expiresIn: "8h" }
    );

    return res.status(200).json({
      success: true,
      message: "Super Admin login successful",
      token,
      user: {
        id: superAdmin._id,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.role,
        isMaster: superAdmin.isMaster
      }
    });

  } catch (error) {
    console.error("Super Admin Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during Super Admin login"
    });
  }
};

// Create Another Super Admin
const createSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must have at least 2 characters"
      });
    }

    if (password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Password must have at least 12 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await SuperAdmin.findOne({
      email: normalizedEmail
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email already registered as Super Admin"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newSuperAdmin = await SuperAdmin.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "superadmin",
      isMaster: false,
      isActive: true,
      createdBy: req.superAdmin.id
    });

    return res.status(201).json({
      success: true,
      message: "Super Admin created successfully",
      data: {
        id: newSuperAdmin._id,
        name: newSuperAdmin.name,
        email: newSuperAdmin.email,
        role: newSuperAdmin.role,
        isMaster: newSuperAdmin.isMaster,
        isActive: newSuperAdmin.isActive
      }
    });

  } catch (error) {
    console.error("Create Super Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create Super Admin"
    });
  }
};

module.exports = {
  loginSuperAdmin,
  createSuperAdmin
};
