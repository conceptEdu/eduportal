
const mongoose = require("mongoose");

const School = require("../models/School");
const Class = require("../models/Class");
const Section = require("../models/Section");
const GlobalSection = require("../models/GlobalSection");
const SchoolSectionSelection = require("../models/SchoolSectionSelection");

const sendError = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message
  });
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// =====================================
// VALIDATE SCHOOL AND CLASS
// =====================================

const getSelectionContext = async (schoolId, classId) => {
  if (!isValidId(schoolId) || !isValidId(classId)) {
    throw new Error("INVALID_ID");
  }

  const school = await School.findOne({
    _id: schoolId,
    isActive: true
  }).lean();

  if (!school) {
    throw new Error("SCHOOL_NOT_FOUND");
  }

  const selectedClass = await Class.findOne({
    _id: classId,
    schoolId,
    isActive: true
  }).lean();

  if (!selectedClass) {
    throw new Error("CLASS_NOT_FOUND");
  }

  return { school, selectedClass };
};

// =====================================
// GET GLOBAL SECTIONS FOR SCHOOL CLASS
// =====================================

const getMyGlobalSectionSelections = async (req, res) => {
  try {
    const { school, selectedClass } =
      await getSelectionContext(req.schoolId, req.query.classId);

    const [globalSections, mappings] = await Promise.all([
      GlobalSection.find({
        isActive: true
      })
        .sort({ name: 1 })
        .lean(),

      SchoolSectionSelection.find({
        schoolId: school._id,
        classId: selectedClass._id,
        isActive: true
      })
        .select("globalSectionId sectionId")
        .lean()
    ]);

    const mappingMap = new Map(
      mappings.map((item) => [
        String(item.globalSectionId),
        String(item.sectionId)
      ])
    );

    const data = globalSections.map((item) => ({
      _id: item._id,
      name: item.name,
      isSelected: mappingMap.has(String(item._id)),
      sectionId: mappingMap.get(String(item._id)) || null
    }));

    return res.status(200).json({
      success: true,
      message: "Global Section selections loaded successfully.",
      data: {
        school: {
          _id: school._id,
          name: school.name
        },
        class: {
          _id: selectedClass._id,
          classNumber: selectedClass.classNumber,
          name: selectedClass.name
        },
        sections: data
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// =====================================
// SAVE GLOBAL SECTION SELECTIONS
// =====================================

const updateMyGlobalSectionSelections = async (req, res) => {
  try {
    const { school, selectedClass } =
      await getSelectionContext(req.schoolId, req.body.classId);

    const { globalSectionIds } = req.body;

    if (!Array.isArray(globalSectionIds)) {
      throw new Error("INVALID_SECTION_LIST");
    }

    if (globalSectionIds.length > 30) {
      throw new Error("TOO_MANY_SECTIONS");
    }

    const uniqueIds = [...new Set(globalSectionIds.map(String))];

    if (uniqueIds.length !== globalSectionIds.length) {
      throw new Error("DUPLICATE_SECTIONS");
    }

    for (const id of uniqueIds) {
      if (!isValidId(id)) {
        throw new Error("INVALID_SECTION_ID");
      }
    }

    // Only active Global Sections can be selected
    const globalSections = uniqueIds.length
      ? await GlobalSection.find({
          _id: { $in: uniqueIds },
          isActive: true
        }).lean()
      : [];

    if (globalSections.length !== uniqueIds.length) {
      throw new Error("INVALID_SECTION_SELECTION");
    }

    const existingMappings = await SchoolSectionSelection.find({
      schoolId: school._id,
      classId: selectedClass._id
    }).lean();

    const mappingMap = new Map(
      existingMappings.map((item) => [
        String(item.globalSectionId),
        item
      ])
    );

    const savedSections = [];

    for (const globalSection of globalSections) {
      const globalId = String(globalSection._id);

      let localSection = null;
      const existingMapping = mappingMap.get(globalId);

      // Reuse previously mapped local Section
      if (existingMapping) {
        localSection = await Section.findOne({
          _id: existingMapping.sectionId,
          schoolId: school._id,
          classId: selectedClass._id
        });
      }

      // Reuse an existing legacy Section with the same name
      if (!localSection) {
        localSection = await Section.findOne({
          schoolId: school._id,
          classId: selectedClass._id,
          name: globalSection.name
        });
      }

      // Create local Section only if it does not exist
      if (!localSection) {
        localSection = await Section.create({
          schoolId: school._id,
          classId: selectedClass._id,
          name: globalSection.name,
          isActive: true
        });
      } else if (!localSection.isActive) {
        localSection.isActive = true;
        await localSection.save();
      }

      // Create or reactivate mapping
      const mapping = await SchoolSectionSelection.findOneAndUpdate(
        {
          schoolId: school._id,
          classId: selectedClass._id,
          globalSectionId: globalSection._id
        },
        {
          $set: {
            sectionId: localSection._id,
            isActive: true
          },
          $setOnInsert: {
            schoolId: school._id,
            classId: selectedClass._id,
            globalSectionId: globalSection._id
          }
        },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true
        }
      );

      savedSections.push({
        globalSectionId: globalSection._id,
        name: globalSection.name,
        sectionId: localSection._id,
        selectionId: mapping._id
      });
    }

    // Unselected mappings become inactive.
    // Local Section records are deliberately preserved.
    await SchoolSectionSelection.updateMany(
      {
        schoolId: school._id,
        classId: selectedClass._id,
        globalSectionId: { $nin: uniqueIds }
      },
      {
        $set: { isActive: false }
      }
    );

    return res.status(200).json({
      success: true,
      message: "Global Sections successfully updated.",
      data: {
        schoolId: school._id,
        classId: selectedClass._id,
        selectedSections: savedSections,
        totalSelected: savedSections.length
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// =====================================
// ERROR HANDLER
// =====================================

const handleError = (res, error) => {
  console.error("Global Section Selection Error:", error);

  const errors = {
    INVALID_ID: [400, "Invalid School or Class ID."],
    SCHOOL_NOT_FOUND: [404, "Active School not found."],
    CLASS_NOT_FOUND: [404, "Active Class not found in this School."],
    INVALID_SECTION_LIST: [400, "Global Section IDs की सही List भेजें।"],
    TOO_MANY_SECTIONS: [400, "एक Class में अधिकतम 30 Sections चुन सकते हैं।"],
    DUPLICATE_SECTIONS: [400, "Duplicate Sections नहीं चुन सकते।"],
    INVALID_SECTION_ID: [400, "Invalid Global Section ID."],
    INVALID_SECTION_SELECTION: [400, "कुछ Sections Active Global Master में उपलब्ध नहीं हैं।"]
  };

  const result = errors[error.message];

  if (result) {
    return sendError(res, result[0], result[1]);
  }

  if (error.code === 11000) {
    return sendError(
      res,
      409,
      "Section Mapping पहले से मौजूद है। कृपया दोबारा प्रयास करें।"
    );
  }

  return sendError(
    res,
    500,
    "Global Section Selection में समस्या हुई।"
  );
};

module.exports = {
  getMyGlobalSectionSelections,
  updateMyGlobalSectionSelections
};
