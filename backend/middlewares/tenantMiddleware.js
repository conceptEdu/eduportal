
const School = require("../models/School");

const ALLOWED_DOMAINS = [
  "knhs.portalssp.in",
  "phskandsar.portalssp.in"
];

const tenantMiddleware = async (req, res, next) => {
  try {
    const origin = req.get("origin");
    const schoolDomainHeader = req.get("x-school-domain");

    let hostname;

    // Browser request: identify school from Origin
    if (origin) {
      let url;

      try {
        url = new URL(origin);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid school origin."
        });
      }

      if (
        process.env.NODE_ENV === "production" &&
        url.protocol !== "https:"
      ) {
        return res.status(400).json({
          success: false,
          message: "HTTPS origin is required."
        });
      }

      hostname = url.hostname.toLowerCase();
    } 
    // Postman / API testing: use explicit school domain
    else if (schoolDomainHeader) {
      hostname = schoolDomainHeader.trim().toLowerCase();
    } else {
      return res.status(400).json({
        success: false,
        message: "School origin or X-School-Domain is required."
      });
    }

    if (!ALLOWED_DOMAINS.includes(hostname)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized school domain."
      });
    }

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
