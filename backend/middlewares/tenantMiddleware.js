
const School = require("../models/School");

const tenantMiddleware = async (req, res, next) => {
  try {
    // Browser se frontend ka origin lena
    const origin = req.get("origin");

    if (!origin) {
      return res.status(400).json({
        success: false,
        message: "School domain could not be identified."
      });
    }

    // Origin se hostname nikalna
    let hostname;

    try {
      hostname = new URL(origin).hostname
        .toLowerCase()
        .replace(/^www\./, "");
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: "Invalid origin."
      });
    }

    // MongoDB mein school khojna
    const school = await School.findOne({
      domain: hostname,
      isActive: true
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found or inactive."
      });
    }

    // School information request mein attach karna
    req.school = school;
    req.schoolId = school._id;

    next();

  } catch (error) {
    console.error("Tenant Middleware Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to identify school."
    });
  }
};

module.exports = tenantMiddleware;
