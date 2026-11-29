
const mongoose = require("mongoose");

const chapterSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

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
      default: null
    },

    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true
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

// Chapter number unique within each school and subject
chapterSchema.index(
  { schoolId: 1, subjectId: 1, chapterNumber: 1 },
  { unique: true }
);

// School-wise chapter search
chapterSchema.index({
  schoolId: 1,
  subjectId: 1,
  isActive: 1,
  chapterNumber: 1
});

module.exports = mongoose.model("Chapter", chapterSchema);
