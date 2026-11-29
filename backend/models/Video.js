
const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema(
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
      trim: true,
      maxlength: 200
    },

    youtubeUrl: {
      type: String,
      required: true,
      trim: true
    },

    youtubeVideoId: {
      type: String,
      required: true,
      trim: true
    },

    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chapter",
      required: true
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    language: {
      type: String,
      enum: ["Hindi", "English"],
      default: "Hindi"
    },

    displayOrder: {
      type: Number,
      default: 1,
      min: 1
    },

    isPublished: {
      type: Boolean,
      default: false
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// School-wise video listing
videoSchema.index({
  schoolId: 1,
  chapterId: 1,
  isPublished: 1,
  displayOrder: 1
});

// School-wise teacher video management
videoSchema.index({
  schoolId: 1,
  createdBy: 1,
  createdAt: -1
});

module.exports = mongoose.model("Video", videoSchema);
