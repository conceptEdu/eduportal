
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const StudentAdmission = require("../models/StudentAdmission");

// ========================================
// SCHOOL VALIDATION
// ========================================

const getSchoolId = (req) => {
  if (!req.schoolId) {
    throw new Error("School identification is required");
  }

  return req.schoolId;
};

// ========================================
// FIND ADMISSION WITH EXPIRED LOCK RESET
// ========================================

const findAdmission = async (schoolId, admissionNumber) => {
  let admission = await StudentAdmission.findOne({
    schoolId,
    admissionNumber
  }).select("+registrationPinHash");

  if (!admission) {
    return null;
  }

  const now = new Date();

  // Reset failed attempts after 24-hour lock expires
  if (
    admission.lockedUntil &&
    admission.lockedUntil <= now &&
    !admission.isClaimed
  ) {
    await StudentAdmission.updateOne(
      {
        _id: admission._id,
        schoolId,
        isClaimed: false,
        lockedUntil: {
          $ne: null,
          $lte: now
        }
      },
      {
        $set: {
          failedAttempts: 0,
          lockedUntil: null
        }
      }
    );

    // Fetch fresh admission data
    admission = await StudentAdmission.findOne({
      _id: admission._id,
      schoolId
    }).select("+registrationPinHash");
  }

  return admission;
};

// ========================================
// ATOMIC FAILED PIN ATTEMPT
// ========================================

const recordFailedPinAttempt = async (
  admissionId,
  schoolId
) => {
  const now = new Date();

  const lockExpiry = new Date(
    now.getTime() + 24 * 60 * 60 * 1000
  );

  return StudentAdmission.findOneAndUpdate(
    {
      _id: admissionId,
      schoolId,
      isActive: true,
      isClaimed: false,
      pinExpiresAt: { $gt: now },
      failedAttempts: { $lt: 5 },
      $or: [
        { lockedUntil: null },
        { lockedUntil: { $lte: now } }
      ]
    },
    [
      {
        $set: {
          failedAttempts: {
            $add: [
              { $ifNull: ["$failedAttempts", 0] },
              1
            ]
          }
        }
      },
      {
        $set: {
          lockedUntil: {
            $cond: [
              { $gte: ["$failedAttempts", 5] },
              lockExpiry,
              "$lockedUntil"
            ]
          }
        }
      }
    ],
    { new: true }
  );
};

// ========================================
// 1. VERIFY ADMISSION NUMBER AND PIN
// ========================================

const verifyStudentAdmission = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    const {
      admissionNumber,
      registrationPIN,
      mobile
    } = req.body;

    if (!admissionNumber || !registrationPIN || !mobile) {
      return res.status(400).json({
        success: false,
        message: "Admission Number, Registration PIN and Mobile are required"
      });
    }

    const cleanAdmissionNumber = String(admissionNumber)
      .trim()
      .toUpperCase();

    const cleanMobile = String(mobile).replace(/\D/g, "");

    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number"
      });
    }

    if (!/^[0-9]{6}$/.test(String(registrationPIN))) {
      return res.status(400).json({
        success: false,
        message: "Registration PIN must contain 6 digits"
      });
    }

    let admission = await findAdmission(
      schoolId,
      cleanAdmissionNumber
    );

    if (!admission || !admission.isActive) {
      return res.status(404).json({
        success: false,
        message: "Invalid Admission Number or inactive admission"
      });
    }

    if (admission.isClaimed) {
      return res.status(409).json({
        success: false,
        message: "This admission is already registered"
      });
    }

    const now = new Date();

    if (admission.lockedUntil && admission.lockedUntil > now) {
      return res.status(423).json({
        success: false,
        message: "Too many failed attempts. Try again later."
      });
    }

    if (admission.failedAttempts >= 5) {
      return res.status(423).json({
        success: false,
        message: "Registration is locked"
      });
    }

    if (admission.pinExpiresAt <= now) {
      return res.status(400).json({
        success: false,
        message: "Registration PIN has expired"
      });
    }

    const isPinCorrect = await bcrypt.compare(
      String(registrationPIN),
      admission.registrationPinHash
    );

    if (!isPinCorrect) {
      const updatedAdmission = await recordFailedPinAttempt(
        admission._id,
        schoolId
      );

      if (!updatedAdmission) {
        return res.status(423).json({
          success: false,
          message: "Registration is locked or unavailable"
        });
      }

      const failedAttempts = updatedAdmission.failedAttempts;

      return res.status(400).json({
        success: false,
        message:
          failedAttempts >= 5
            ? "Too many incorrect PIN attempts. Locked for 24 hours."
            : "Incorrect Registration PIN",
        remainingAttempts: Math.max(
          0,
          5 - failedAttempts
        )
      });
    }

    // Recheck admission after PIN verification
    const currentAdmission = await StudentAdmission.findOne({
      _id: admission._id,
      schoolId,
      isActive: true,
      isClaimed: false,
      failedAttempts: { $lt: 5 },
      pinExpiresAt: { $gt: new Date() },
      $or: [
        { lockedUntil: null },
        { lockedUntil: { $lte: new Date() } }
      ]
    });

    if (!currentAdmission) {
      return res.status(409).json({
        success: false,
        message: "Admission is no longer available for registration"
      });
    }

    // Check mobile within same school
    const existingMobile = await User.findOne({
      schoolId,
      mobile: cleanMobile
    });

    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: "This mobile number is already registered"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admission verified. You can proceed with OTP verification.",
      student: {
        name: currentAdmission.studentName,
        admissionNumber: currentAdmission.admissionNumber,
        classId: currentAdmission.classId,
        sectionId: currentAdmission.sectionId,
        streamId: currentAdmission.streamId
      }
    });

  } catch (error) {
    console.error("Student admission verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Student admission verification failed"
    });
  }
};

// ========================================
// 2. REGISTER STUDENT AFTER FIREBASE OTP
// ========================================

const registerStudent = async (req, res) => {
  let reservedAdmission = null;
  let createdUserId = null;

  try {
    const schoolId = getSchoolId(req);

    const {
      admissionNumber,
      registrationPIN,
      mobile,
      password,
      firebaseIdToken
    } = req.body;

    if (
      !admissionNumber ||
      !registrationPIN ||
      !mobile ||
      !password ||
      !firebaseIdToken
    ) {
      return res.status(400).json({
        success: false,
        message: "All registration fields are required"
      });
    }

    const cleanAdmissionNumber = String(admissionNumber)
      .trim()
      .toUpperCase();

    const cleanMobile = String(mobile).replace(/\D/g, "");

    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number"
      });
    }

    if (!/^[0-9]{6}$/.test(String(registrationPIN))) {
      return res.status(400).json({
        success: false,
        message: "Registration PIN must contain 6 digits"
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    // Firebase OTP verification
    const { auth } = require("../config/firebaseAdmin");

    const decodedToken = await auth.verifyIdToken(
      firebaseIdToken
    );

    if (!decodedToken.phone_number) {
      return res.status(401).json({
        success: false,
        message: "Firebase phone verification is missing"
      });
    }

    const verifiedMobile = decodedToken.phone_number.replace(
      /\D/g,
      ""
    );

    if (verifiedMobile.slice(-10) !== cleanMobile) {
      return res.status(401).json({
        success: false,
        message: "Verified mobile number does not match"
      });
    }

    // School-wise admission search
    const admission = await findAdmission(
      schoolId,
      cleanAdmissionNumber
    );

    if (!admission || !admission.isActive || admission.isClaimed) {
      return res.status(400).json({
        success: false,
        message: "Invalid, inactive or already registered admission"
      });
    }

    const now = new Date();

    if (admission.lockedUntil && admission.lockedUntil > now) {
      return res.status(423).json({
        success: false,
        message: "Registration is temporarily locked"
      });
    }

    if (admission.failedAttempts >= 5) {
      return res.status(423).json({
        success: false,
        message: "Registration is locked due to failed PIN attempts"
      });
    }

    if (admission.pinExpiresAt <= now) {
      return res.status(400).json({
        success: false,
        message: "Registration PIN has expired"
      });
    }

    const isPinCorrect = await bcrypt.compare(
      String(registrationPIN),
      admission.registrationPinHash
    );

    if (!isPinCorrect) {
      const updatedAdmission = await recordFailedPinAttempt(
        admission._id,
        schoolId
      );

      if (!updatedAdmission) {
        return res.status(423).json({
          success: false,
          message: "Registration is locked or unavailable"
        });
      }

      const failedAttempts = updatedAdmission.failedAttempts;

      return res.status(400).json({
        success: false,
        message:
          failedAttempts >= 5
            ? "Too many incorrect PIN attempts. Locked for 24 hours."
            : "Incorrect Registration PIN",
        remainingAttempts: Math.max(
          0,
          5 - failedAttempts
        )
      });
    }

    // Check duplicate User within same school
    const existingUser = await User.findOne({
      schoolId,
      $or: [
        { admissionNumber: cleanAdmissionNumber },
        { mobile: cleanMobile }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Admission Number or Mobile Number is already registered"
      });
    }

    const userId = new mongoose.Types.ObjectId();

    const hashedPassword = await bcrypt.hash(
      String(password),
      12
    );

    // Atomically reserve admission.
    // Only one registration request can claim it.
    reservedAdmission = await StudentAdmission.findOneAndUpdate(
      {
        _id: admission._id,
        schoolId,
        isActive: true,
        isClaimed: false,
        failedAttempts: { $lt: 5 },
        pinExpiresAt: { $gt: new Date() },
        $or: [
          { lockedUntil: null },
          { lockedUntil: { $lte: new Date() } }
        ]
      },
      {
        $set: {
          isClaimed: true,
          claimedBy: userId,
          failedAttempts: 0,
          lockedUntil: null
        }
      },
      { new: true }
    );

    if (!reservedAdmission) {
      return res.status(409).json({
        success: false,
        message: "Admission is already claimed or unavailable"
      });
    }

    // Create school-specific student
    const student = new User({
      _id: userId,
      schoolId,
      name: reservedAdmission.studentName,
      admissionNumber: reservedAdmission.admissionNumber,
      mobile: cleanMobile,
      password: hashedPassword,
      role: "student",
      classId: reservedAdmission.classId,
      sectionId: reservedAdmission.sectionId,
      streamId: reservedAdmission.streamId,
      isActive: true
    });

    await student.save();

    createdUserId = student._id;

    // JWT includes schoolId
    const token = jwt.sign(
      {
        userId: student._id.toString(),
        role: student.role,
        schoolId: student.schoolId.toString()
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(201).json({
      success: true,
      message: "Student registration successful",
      token,
      student: {
        id: student._id,
        name: student.name,
        admissionNumber: student.admissionNumber,
        mobile: student.mobile,
        role: student.role,
        schoolId: student.schoolId,
        classId: student.classId,
        sectionId: student.sectionId,
        streamId: student.streamId
      }
    });

  } catch (error) {
    console.error("Student registration error:", error);

    // Rollback only this request's reservation
    if (reservedAdmission && !createdUserId) {
      try {
        await StudentAdmission.updateOne(
          {
            _id: reservedAdmission._id,
            schoolId: req.schoolId,
            isClaimed: true,
            claimedBy: reservedAdmission.claimedBy
          },
          {
            $set: {
              isClaimed: false,
              claimedBy: null
            }
          }
        );

      } catch (rollbackError) {
        console.error(
          "Admission rollback error:",
          rollbackError
        );
      }
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Admission Number or Mobile Number already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Student registration failed"
    });
  }
};

module.exports = {
  verifyStudentAdmission,
  registerStudent
};
