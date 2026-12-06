
const mongoose = require("mongoose");

const schoolSubjectSchema = new mongoose.Schema(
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

    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: true
    },

    streamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null
    },

    globalSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GlobalSubject",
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

// एक Section में एक Global Subject की केवल एक Entry
schoolSubjectSchema.index(
  {
    schoolId: 1,
    classId: 1,
    sectionId: 1,
    globalSubjectId: 1
  },
  {
    unique: true,
    name: "unique_school_section_subject"
  }
);

// Section-wise Subject Search
schoolSubjectSchema.index({
  schoolId: 1,
  classId: 1,
  sectionId: 1,
  streamId: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "SchoolSubject",
  schoolSubjectSchema
);
