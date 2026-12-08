
const mongoose = require("mongoose");

const globalSectionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 10,
      match: /^[A-Z0-9]{1,10}$/
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "global_sections"
  }
);

globalSectionSchema.index({ name: 1 }, { unique: true });
globalSectionSchema.index({ isActive: 1 });

module.exports = mongoose.model(
  "GlobalSection",
  globalSectionSchema
);
