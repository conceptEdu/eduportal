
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

// One Global Class per State, Board and Class Number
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

// Active Classes search index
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
