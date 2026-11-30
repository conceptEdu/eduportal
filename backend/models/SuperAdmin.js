
const mongoose = require("mongoose");

const superAdminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["superadmin"],
      default: "superadmin",
      immutable: true
    },

    isMaster: {
      type: Boolean,
      default: false,
      immutable: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null
    }
  },
  {
    timestamps: true
  }
);

superAdminSchema.index(
  { email: 1 },
  { unique: true }
);

superAdminSchema.index({
  isActive: 1,
  isMaster: 1
});

module.exports = mongoose.model(
  "SuperAdmin",
  superAdminSchema
);
