
const mongoose = require("mongoose");

const studentAdmissionSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
      index: true
    },

    admissionNumber: {
      type: String,
      required: [true, "Admission number is required"],
      trim: true,
      uppercase: true
    },

    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: [true, "Class is required"]
    },

    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: [true, "Section is required"]
    },

    streamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null
    },

    // Old subject assignments - kept for compatibility
    selectedSubjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject"
      }
    ],

    // New common curriculum subject assignments
    selectedGlobalSubjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "GlobalSubject"
      }
    ],

    registrationPinHash: {
      type: String,
      required: true,
      select: false
    },

    pinExpiresAt: {
      type: Date,
      required: true
    },

    failedAttempts: {
      type: Number,
      default: 0,
      min: 0
    },

    lockedUntil: {
      type: Date,
      default: null
    },

    isClaimed: {
      type: Boolean,
      default: false
    },

    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    isActive: {
      type: Boolean,
      default: true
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

// Admission Number unique within each school
studentAdmissionSchema.index(
  { schoolId: 1, admissionNumber: 1 },
  { unique: true }
);

// School-wise active student search
studentAdmissionSchema.index({
  schoolId: 1,
  isActive: 1,
  admissionNumber: 1
});

module.exports = mongoose.model(
  "StudentAdmission",
  studentAdmissionSchema
);
