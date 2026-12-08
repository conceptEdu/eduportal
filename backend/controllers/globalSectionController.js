
const mongoose = require("mongoose");
const GlobalSection = require("../models/GlobalSection");

// =====================================
// VALIDATION
// =====================================

const validateSectionName = (name) => {
  const normalizedName = String(name || "")
    .trim()
    .toUpperCase();

  if (!/^[A-Z0-9]{1,10}$/.test(normalizedName)) {
    return null;
  }

  return normalizedName;
};

const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// =====================================
// 1. CREATE GLOBAL SECTION
// =====================================

const createGlobalSection = async (req, res) => {
  try {
    const name = validateSectionName(req.body.name);

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Valid Section Name is required (A-Z, 0-9)."
      });
    }

    const section = await GlobalSection.create({
      name
    });

    return res.status(201).json({
      success: true,
      message: "Global Section created successfully.",
      data: section
    });

  } catch (error) {
    console.error("Create Global Section Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This Global Section already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create Global Section."
    });
  }
};

// =====================================
// 2. GET GLOBAL SECTIONS
// =====================================

const getGlobalSections = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status === "active") {
      filter.isActive = true;
    }

    if (req.query.status === "inactive") {
      filter.isActive = false;
    }

    const sections = await GlobalSection.find(filter)
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: sections.length,
      data: sections
    });

  } catch (error) {
    console.error("Get Global Sections Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch Global Sections."
    });
  }
};

// =====================================
// 3. UPDATE GLOBAL SECTION
// =====================================

const updateGlobalSection = async (req, res) => {
  try {
    const { id } = req.params;
    const name = validateSectionName(req.body.name);

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Section ID."
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Valid Section Name is required."
      });
    }

    const section = await GlobalSection.findOneAndUpdate(
      { _id: id },
      { $set: { name } },
      {
        new: true,
        runValidators: true
      }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Global Section not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Global Section updated successfully.",
      data: section
    });

  } catch (error) {
    console.error("Update Global Section Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This Global Section name already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update Global Section."
    });
  }
};

// =====================================
// 4. ACTIVATE / DEACTIVATE
// =====================================

const updateGlobalSectionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Section ID."
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Valid status is required."
      });
    }

    const section = await GlobalSection.findOneAndUpdate(
      { _id: id },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Global Section not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Global Section activated successfully."
        : "Global Section deactivated successfully.",
      data: section
    });

  } catch (error) {
    console.error("Update Global Section Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update Global Section status."
    });
  }
};

module.exports = {
  createGlobalSection,
  getGlobalSections,
  updateGlobalSection,
  updateGlobalSectionStatus
};
