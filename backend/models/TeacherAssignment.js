
const mongoose = require("mongoose");

const teacherAssignmentSchema = new mongoose.Schema(
  {
    // School identification
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true
    },

    // Teacher identification
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Class identification
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true
    },

    // Section identification
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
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

// One teacher cannot have duplicate active assignment
// for the same class and section within a school.
teacherAssignmentSchema.index(
  {
    schoolId: 1,
    teacherId: 1,
    classId: 1,
    sectionId: 1
  },
  { unique: true }
);

// School-wise assignment search
teacherAssignmentSchema.index({
  schoolId: 1,
  teacherId: 1,
  isActive: 1
});

teacherAssignmentSchema.index({
  schoolId: 1,
  classId: 1,
  sectionId: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "TeacherAssignment",
  teacherAssignmentSchema
);
