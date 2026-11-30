
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const SuperAdmin = require("../models/SuperAdmin");

const protectSuperAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Super Admin authentication required"
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    const jwtSecret = process.env.SUPER_ADMIN_JWT_SECRET;

    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "Super Admin JWT Secret is not configured"
      });
    }

    const decoded = jwt.verify(token, jwtSecret);

    if (
      decoded.tokenType !== "superadmin" ||
      decoded.role !== "superadmin" ||
      !decoded.userId ||
      !mongoose.Types.ObjectId.isValid(decoded.userId)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid Super Admin token"
      });
    }

    const superAdmin = await SuperAdmin.findOne({
      _id: decoded.userId,
      role: "superadmin",
      isActive: true
    }).select("_id name email role isMaster isActive");

    if (!superAdmin) {
      return res.status(401).json({
        success: false,
        message: "Super Admin account not found or inactive"
      });
    }

    req.superAdmin = {
      id: superAdmin._id.toString(),
      name: superAdmin.name,
      email: superAdmin.email,
      role: superAdmin.role,
      isMaster: superAdmin.isMaster
    };

    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Super Admin session expired. Please login again."
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid Super Admin token"
      });
    }

    console.error("Super Admin Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Super Admin authentication error"
    });
  }
};

module.exports = {
  protectSuperAdmin
};
