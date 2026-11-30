
const School = require("../models/School");

// Add New School
const createSchool = async (req, res) => {
  try {
    const { name, slug, domain, plan } = req.body;

    if (!name || !slug || !domain) {
      return res.status(400).json({
        success: false,
        message: "School name, slug and domain are required"
      });
    }

    const normalizedName = name.trim();
    const normalizedSlug = slug.trim().toLowerCase();
    const normalizedDomain = domain.trim().toLowerCase();

    if (normalizedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "School name must have at least 2 characters"
      });
    }

    if (!/^[a-z0-9-]+$/.test(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "Slug can contain only lowercase letters, numbers and hyphens"
      });
    }

    // Only the two approved school subdomains are allowed.
    const allowedDomains = [
      "knhs.portalssp.in",
      "phskandsar.portalssp.in"
    ];

    if (!allowedDomains.includes(normalizedDomain)) {
      return res.status(400).json({
        success: false,
        message: "Only approved school domains are allowed"
      });
    }

    const allowedPlans = ["free", "basic", "premium"];
    const selectedPlan = plan || "free";

    if (!allowedPlans.includes(selectedPlan)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school plan"
      });
    }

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
