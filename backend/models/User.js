
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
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
      minlength: 2,
      maxlength: 100
    },

    email: {
      type: String,
      required: function () {
        return this.role !== "student";
      },
      lowercase: true,
      trim: true
    },

    admissionNumber: {
      type: String,
      trim: true,
      uppercase: true
    },

    mobile: {
      type: String,
      trim: true,
      match: [
        /^[0-9]{10}$/,
        "Enter a valid 10-digit mobile number"
      ],
      required: function () {
        return this.role === "student";
      }
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["student", "teacher", "admin"],
      default: "student",
      required: true
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: function () {
        return this.role === "student";
      },
      default: null
    },

    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: function () {
        return this.role === "student";
      },
      default: null
    },

    streamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null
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

// Admission Number unique within each school
userSchema.index(
  { schoolId: 1, admissionNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      admissionNumber: { $type: "string" }
    }
  }
);

// Email unique within each school
userSchema.index(
  { schoolId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" }
    }
  }
);

// Mobile unique within each school
userSchema.index(
  { schoolId: 1, mobile: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mobile: { $type: "string" }
    }
  }
);

// School-wise student and teacher search
userSchema.index({
  schoolId: 1,
  role: 1,
  classId: 1,
  sectionId: 1,
  streamId: 1
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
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
      minlength: 2,
      maxlength: 100
    },

    email: {
      type: String,
      required: function () {
        return this.role !== "student";
      },
      lowercase: true,
      trim: true
    },

    admissionNumber: {
      type: String,
      trim: true,
      uppercase: true
    },

    mobile: {
      type: String,
      trim: true,
      match: [
        /^[0-9]{10}$/,
        "Enter a valid 10-digit mobile number"
      ],
      required: function () {
        return this.role === "student";
      }
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["student", "teacher", "admin"],
      default: "student",
      required: true
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: function () {
        return this.role === "student";
      },
      default: null
    },

    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: function () {
        return this.role === "student";
      },
      default: null
    },

    streamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null
    },

    // Subjects selected by School Admin
    selectedSubjects: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Subject"
        }
      ],
      default: []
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

// Admission Number unique within each school
userSchema.index(
  { schoolId: 1, admissionNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      admissionNumber: { $type: "string" }
    }
  }
);

// Email unique within each school
userSchema.index(
  { schoolId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" }
    }
  }
);

// Mobile unique within each school
userSchema.index(
  { schoolId: 1, mobile: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mobile: { $type: "string" }
    }
  }
);

// School-wise student and teacher search
userSchema.index({
  schoolId: 1,
  role: 1,
  classId: 1,
  sectionId: 1,
  streamId: 1
});

module.exports = mongoose.model("User", userSchema);

});

module.exports = mongoose.model("User", userSchema);
