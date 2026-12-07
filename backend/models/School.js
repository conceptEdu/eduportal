
const mongoose = require("mongoose");

const schoolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug can contain only lowercase letters, numbers and hyphens"
      ]
    },

    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true
    },

    // Global Curriculum Settings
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

    isActive: {
      type: Boolean,
      default: true
    },

    plan: {
      type: String,
      enum: ["free", "basic", "premium"],
      default: "free"
    }
  },
  {
    timestamps: true
  }
);

// Search active schools
schoolSchema.index({
  isActive: 1,
  name: 1
});

// Search schools by curriculum
schoolSchema.index({
  state: 1,
  board: 1,
  academicSession: 1,
  isActive: 1
});

module.exports = mongoose.model("School", schoolSchema);
