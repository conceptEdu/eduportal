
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

module.exports = mongoose.model("School", schoolSchema);
