
const mongoose = require("mongoose");

const chapterSchema = new mongoose.Schema(
  {
    // Shared Curriculum Identification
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
      uppercase: true,
      default: "JAC"
    },

    academicSession: {
      type: String,
      required: true,
      trim: true,
      default: "2026-27"
    },

    // Academic Class
    classNumber: {
      type: Number,
      required: true,
      enum: [9, 10, 11, 12]
    },

    // Stream is null for classes 9 and 10
    stream: {
      type: String,
      enum: ["Arts", "Science", "Commerce", null],
      default: null
    },

    // Shared Subject Identification
    subjectKey: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },

    subjectName: {
      type: String,
      required: true,
      trim: true
    },

    // Chapter Details
    title: {
      type: String,
      required: true,
      trim: true
    },

    chapterNumber: {
      type: Number,
      required: true,
      min: 1
    },

    book: {
      type: String,
      default: null,
      trim: true
    },

    description: {
      type: String,
      default: "",
      trim: true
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

// Unique chapter number within a curriculum subject
chapterSchema.index(
  {
    state: 1,
    board: 1,
    academicSession: 1,
    classNumber: 1,
    stream: 1,
    subjectKey: 1,
    chapterNumber: 1
  },
  {
    unique: true
  }
);

// Curriculum chapter search
chapterSchema.index({
  state: 1,
  board: 1,
  academicSession: 1,
  classNumber: 1,
  stream: 1,
  subjectKey: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "Chapter",
  chapterSchema,
  "curriculum_chapters"
);
