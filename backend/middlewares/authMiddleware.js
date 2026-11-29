
const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  try {
    // 1. Check School identification
    if (!req.schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification is required"
      });
    }

    // 2. Check JWT Secret
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration error"
      });
    }

    // 3. Check Authorization Header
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

    // 6. Check required JWT fields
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

    // 7. Cross-School Access Protection
    if (
      String(decoded.schoolId) !== String(req.schoolId)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied: School mismatch"
      });
    }

    // 8. Attach authenticated user
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      schoolId: decoded.schoolId
    };

    next();

  } catch (error) {
    console.error("Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

module.exports = { protect };
