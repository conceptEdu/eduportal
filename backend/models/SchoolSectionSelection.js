
const mongoose = require("mongoose");

const schoolSectionSelectionSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true
    },

    globalSectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GlobalSection",
      required: true
    },

    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// एक School और Class में एक Global Section की एक ही Mapping
schoolSectionSelectionSchema.index(
  {
    schoolId: 1,
    classId: 1,
    globalSectionId: 1
  },
  {
    unique: true,
    name: "unique_school_class_global_section"
  }
);

// एक Local Section की केवल एक Global Mapping
schoolSectionSelectionSchema.index(
  {
    sectionId: 1
  },
  {
    unique: true,
    name: "unique_local_section_mapping"
  }
);

// School-wise Class Section Selection
schoolSectionSelectionSchema.index({
  schoolId: 1,
  classId: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "SchoolSectionSelection",
  schoolSectionSelectionSchema
);
