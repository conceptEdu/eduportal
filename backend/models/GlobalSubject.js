
const mongoose = require("mongoose");

const globalSubjectSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: true,
      trim: true,
      default: "Jharkhand"
    },

    board: {
      type: String,
      required: true,
      trim: true,
      default: "JAC"
    },

    academicSession: {
      type: String,
      required: true,
      trim: true,
      default: "2026-27"
    },

    classNumber: {
      type: Number,
      required: true,
      min: 9,
      max: 12,
      default: 9
    },

    stream: {
      type: String,
      required: true,
      trim: true,
      enum: ["General", "Arts", "Science", "Commerce"],
      default: "General"
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    subjectCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30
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

// Class, Stream और Curriculum के अनुसार Subject Code Unique
globalSubjectSchema.index(
  {
    state: 1,
    board: 1,
    academicSession: 1,
    classNumber: 1,
    stream: 1,
    subjectCode: 1
  },
  {
    unique: true,
    name: "unique_global_subject_code"
  }
);

// Subject lookup index
globalSubjectSchema.index({
  state: 1,
  board: 1,
  academicSession: 1,
  classNumber: 1,
  stream: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "GlobalSubject",
  globalSubjectSchema
);
