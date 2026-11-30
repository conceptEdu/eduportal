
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
        role: "superadmin"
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

module.exports = {
  loginSuperAdmin
};
