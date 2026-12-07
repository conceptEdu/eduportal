
const mongoose = require("mongoose");

const globalStreamSchema = new mongoose.Schema(
  {
    globalClassId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GlobalClass",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      enum: ["Arts", "Science", "Commerce"]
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

// एक Global Class में एक Stream केवल एक बार बनेगी
globalStreamSchema.index(
  {
    globalClassId: 1,
    name: 1
  },
  {
    unique: true
  }
);

// Active Streams खोजने के लिए
globalStreamSchema.index({
  globalClassId: 1,
  isActive: 1,
  name: 1
});

module.exports = mongoose.model(
  "GlobalStream",
  globalStreamSchema,
  "global_streams"
);
