
const mongoose = require("mongoose");

const classSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    classNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    hasStreams: {
      type: Boolean,
      default: false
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

// Same class number allowed in different schools
// Duplicate class number not allowed within one school
classSchema.index(
  { schoolId: 1, classNumber: 1 },
  { unique: true }
);

// School-wise active class search
classSchema.index({
  schoolId: 1,
  isActive: 1,
  classNumber: 1
});

module.exports = mongoose.model("Class", classSchema);
