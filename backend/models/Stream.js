
const mongoose = require("mongoose");

const streamSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      enum: ["Arts", "Science", "Commerce"]
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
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

// Same stream name allowed in different schools.
// Within one school and class, stream name must be unique.
streamSchema.index(
  { schoolId: 1, classId: 1, name: 1 },
  { unique: true }
);

// School-wise active stream search
streamSchema.index({
  schoolId: 1,
  classId: 1,
  isActive: 1
});

module.exports = mongoose.model("Stream", streamSchema);
