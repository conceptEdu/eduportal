
const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    key: {
      type: String,
      trim: true,
      default: null
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    icon: {
      type: String,
      default: ""
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true
    },

    streamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null
    },

    description: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Subject name unique within the same school, class and stream
subjectSchema.index(
  { schoolId: 1, name: 1, classId: 1, streamId: 1 },
  { unique: true }
);

// School-wise subject search
subjectSchema.index({
  schoolId: 1,
  classId: 1,
  streamId: 1,
  isActive: 1
});

module.exports = mongoose.model("Subject", subjectSchema);
