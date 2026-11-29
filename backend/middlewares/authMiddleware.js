
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    // 1. School identification
    if (!req.schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification is required"
      });
    }

    // 2. JWT Secret
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration error"
      });
    }

    // 3. Authorization Header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    // 4. Extract Token
    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    // 5. Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // 6. Validate JWT fields
    if (
      !decoded.userId ||
      !decoded.role ||
      !decoded.schoolId
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload"
      });
    }

    // 7. Validate MongoDB ObjectIds
    if (
      !mongoose.Types.ObjectId.isValid(decoded.userId) ||
      !mongoose.Types.ObjectId.isValid(decoded.schoolId)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid token identifiers"
      });
    }

    // 8. Cross-School Protection
    if (
      String(decoded.schoolId) !== String(req.schoolId)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied: School mismatch"
      });
    }

    // 9. Verify current User from Database
    const user = await User.findOne({
      _id: decoded.userId,
      schoolId: req.schoolId,
      role: decoded.role,
      isActive: true
    }).select("_id name email mobile role schoolId");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found or account is inactive"
      });
    }

    // 10. Attach verified User
    req.user = {
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      schoolId: user.schoolId.toString()
    };

    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Authentication token has expired"
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    console.error("Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication server error"
    });
  }
};

module.exports = { protect };
