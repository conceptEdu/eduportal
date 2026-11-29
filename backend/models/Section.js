
const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    // Class identification
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true
    },

    name: {
      type: String,
      required: true,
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

// Same section name can exist in different schools.
// Within one school and class, section name must be unique.
sectionSchema.index(
  { schoolId: 1, classId: 1, name: 1 },
  { unique: true }
);

// School-wise active section search
sectionSchema.index({
  schoolId: 1,
  classId: 1,
  isActive: 1
});

module.exports = mongoose.model("Section", sectionSchema);
