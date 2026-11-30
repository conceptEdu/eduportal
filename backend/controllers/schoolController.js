
const mongoose = require("mongoose");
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

    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school slug"
      });
    }

    const expectedDomain = `${normalizedSlug}.portalssp.in`;

    if (normalizedDomain !== expectedDomain) {
      return res.status(400).json({
        success: false,
        message: `Domain must be ${expectedDomain}`
      });
    }

    const reservedSlugs = [
      "www", "api", "admin", "portal",
      "app", "mail", "support", "cdn", "ftp"
    ];

    if (reservedSlugs.includes(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "This subdomain is reserved"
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
      data: school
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

// View All Schools
const getSchools = async (req, res) => {
  try {
    const schools = await School.find()
      .select("name slug domain plan isActive createdAt updatedAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: schools.length,
      data: schools
    });
  } catch (error) {
    console.error("Get Schools Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch schools"
    });
  }
};

// Update School Name or Plan
const updateSchool = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, plan } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID"
      });
    }

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "School name must have at least 2 characters"
        });
      }

      updates.name = name.trim();
    }

    if (plan !== undefined) {
      if (!["free", "basic", "premium"].includes(plan)) {
        return res.status(400).json({
          success: false,
          message: "Invalid school plan"
        });
      }

      updates.plan = plan;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update"
      });
    }

    const school = await School.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "School updated successfully",
      data: school
    });
  } catch (error) {
    console.error("Update School Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update school"
    });
  }
};

// Deactivate School (Data Retained)
const deleteSchool = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID"
      });
    }

    const school = await School.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "School deactivated successfully. Its data has been retained.",
      data: {
        id: school._id,
        name: school.name,
        domain: school.domain,
        isActive: school.isActive
      }
    });
  } catch (error) {
    console.error("Deactivate School Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate school"
    });
  }
};

// Activate School
const activateSchool = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID"
      });
    }

    const school = await School.findByIdAndUpdate(
      id,
      { $set: { isActive: true } },
      { new: true, runValidators: true }
    );

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "School activated successfully",
      data: {
        id: school._id,
        name: school.name,
        domain: school.domain,
        isActive: school.isActive
      }
    });
  } catch (error) {
    console.error("Activate School Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to activate school"
    });
  }
};

module.exports = {
  createSchool,
  getSchools,
  updateSchool,
  deleteSchool,
  activateSchool
};
