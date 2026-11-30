
const School = require("../models/School");

const getSchoolHostname = (req) => {
  const origin = req.get("origin");
  const schoolDomainHeader = req.get("x-school-domain");

  let hostname;

  if (origin) {
    let url;

    try {
      url = new URL(origin);
    } catch {
      return {
        error: "Invalid school origin.",
        status: 400
      };
    }

    if (
      process.env.NODE_ENV === "production" &&
      url.protocol !== "https:"
    ) {
      return {
        error: "HTTPS origin is required.",
        status: 400
      };
    }

    hostname = url.hostname.toLowerCase();
  } else if (schoolDomainHeader) {
    hostname = schoolDomainHeader.trim().toLowerCase();
  } else {
    return {
      error: "School origin or X-School-Domain is required.",
      status: 400
    };
  }

  // Only one-level school subdomains are allowed.
  // Example: knhs.portalssp.in
  const validSchoolDomain =
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.portalssp\.in$/;

  if (!validSchoolDomain.test(hostname)) {
    return {
      error: "Unauthorized school domain.",
      status: 403
    };
  }

  return { hostname };
};

const tenantMiddleware = async (req, res, next) => {
  try {
    const result = getSchoolHostname(req);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    // Find school dynamically from MongoDB.
    const school = await School.findOne({
      domain: result.hostname,
      isActive: true
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found or inactive."
      });
    }

    // Attach verified tenant information.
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
