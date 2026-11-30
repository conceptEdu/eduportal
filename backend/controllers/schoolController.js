
const School = require("../models/School");

// Add New School
const createSchool = async (req, res) => {
  try {
    const { name, slug, domain, plan } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "School name and slug are required"
      });
    }

    const normalizedName = name.trim();
    const normalizedSlug = slug.trim().toLowerCase();
    const normalizedDomain = domain
      ? domain.trim().toLowerCase()
      : `${normalizedSlug}.portalssp.in`;

    if (normalizedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "School name must have at least 2 characters"
      });
    }

    // Validate school slug
    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(
        normalizedSlug
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid school slug"
      });
    }

    // Domain must exactly match the school slug.
    const expectedDomain = `${normalizedSlug}.portalssp.in`;

    if (normalizedDomain !== expectedDomain) {
      return res.status(400).json({
        success: false,
        message: `Domain must be ${expectedDomain}`
      });
    }

    // Reserved subdomains cannot be assigned to schools.
    const reservedSlugs = [
      "www",
      "api",
      "admin",
      "portal",
      "app",
      "mail",
      "support",
      "cdn",
      "ftp"
    ];

    if (reservedSlugs.includes(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "This subdomain is reserved"
      });
    }

    // Validate plan
    const allowedPlans = ["free", "basic", "premium"];
    const selectedPlan = plan || "free";

    if (!allowedPlans.includes(selectedPlan)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school plan"
      });
    }

    // Check duplicate slug or domain
    const existingSchool = await School.findOne({
      $or: [
        { slug: normalizedSlug },
        { domain: normalizedDomain }
      ]
    });

    if (existingSchool) {
      return res.status(409).json({
        success: false,
        message: "School slug or domain already exists"
      });
    }

    // Create school
    const school = await School.create({
      name: normalizedName,
      slug: normalizedSlug,
      domain: normalizedDomain,
      plan: selectedPlan,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "School created successfully",
      data: {
        id: school._id,
        name: school.name,
        slug: school.slug,
        domain: school.domain,
        plan: school.plan,
        isActive: school.isActive
      }
    });

  } catch (error) {
    console.error("Create School Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "School slug or domain already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create school"
    });
  }
};

module.exports = {
  createSchool
};
