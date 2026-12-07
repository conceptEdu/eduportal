
const mongoose = require("mongoose");

const globalClassSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: true,
      trim: true
    },

    board: {
      type: String,
      required: true,
      trim: true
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

// एक Board में एक Class Number का केवल एक Global Record
globalClassSchema.index(
  {
    state: 1,
    board: 1,
    classNumber: 1
  },
  {
    unique: true
  }
);

// Active Classes खोजने के लिए
globalClassSchema.index({
  state: 1,
  board: 1,
  isActive: 1,
  classNumber: 1
});

module.exports = mongoose.model(
  "GlobalClass",
  globalClassSchema,
  "global_classes"
);
