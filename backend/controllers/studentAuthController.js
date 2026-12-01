
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const StudentAdmission = require("../models/StudentAdmission");
const { auth } = require("../config/firebaseAdmin");

const MAX_PIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 24 * 60 * 60 * 1000;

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
// INPUT VALIDATION
// ========================================

const validateRegistrationInput = (body) => {
  const {
    admissionNumber,
    registrationPIN,
    mobile,
    password,
    firebaseIdToken
  } = body || {};

  if (
    !admissionNumber ||
    !registrationPIN ||
    !mobile
  ) {
    return {
      error: "Admission Number, Registration PIN and Mobile are required"
    };
  }

  const cleanAdmissionNumber = String(admissionNumber)
    .trim()
    .toUpperCase();

  const cleanMobile = String(mobile).replace(/\D/g, "");

  if (
    !cleanAdmissionNumber ||
    cleanAdmissionNumber.length > 50
  ) {
    return { error: "Invalid Admission Number" };
  }

  if (!/^[0-9]{10}$/.test(cleanMobile)) {
    return { error: "Enter a valid 10-digit mobile number" };
  }

  if (!/^[0-9]{6}$/.test(String(registrationPIN))) {
    return { error: "Registration PIN must contain 6 digits" };
  }

  return {
    cleanAdmissionNumber,
    cleanMobile,
    registrationPIN: String(registrationPIN),
    password,
    firebaseIdToken
  };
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
    now.getTime() + LOCK_DURATION_MS
  );

  return StudentAdmission.findOneAndUpdate(
    {
      _id: admissionId,
      schoolId,
      isActive: true,
      isClaimed: false,
      pinExpiresAt: { $gt: now },
      failedAttempts: { $lt: MAX_PIN_ATTEMPTS },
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
              { $gte: ["$failedAttempts", MAX_PIN_ATTEMPTS] },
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
// CHECK ADMISSION AVAILABILITY
// ========================================

const checkAdmissionAvailability = (admission) => {
  const now = new Date();

  if (!admission || !admission.isActive || admission.isClaimed) {
    return {
      status: 404,
      message: "Invalid, inactive or already registered admission"
    };
  }

  if (
    admission.lockedUntil &&
    admission.lockedUntil > now
  ) {
    return {
      status: 423,
      message: "Registration is temporarily locked"
    };
  }

  if (admission.failedAttempts >= MAX_PIN_ATTEMPTS) {
    return {
      status: 423,
      message: "Registration is locked due to failed PIN attempts"
    };
  }

  if (!admission.pinExpiresAt || admission.pinExpiresAt <= now) {
    return {
      status: 400,
      message: "Registration PIN has expired"
    };
  }

  return null;
};

// ========================================
// HANDLE INCORRECT PIN
// ========================================

const handleIncorrectPin = async (
  res,
  admissionId,
  schoolId
) => {
  const updatedAdmission = await recordFailedPinAttempt(
    admissionId,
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
      failedAttempts >= MAX_PIN_ATTEMPTS
        ? "Too many incorrect PIN attempts. Locked for 24 hours."
        : "Incorrect Registration PIN",
    remainingAttempts: Math.max(
      0,
      MAX_PIN_ATTEMPTS - failedAttempts
    )
  });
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
    } = req.body || {};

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

    if (
      !cleanAdmissionNumber ||
      cleanAdmissionNumber.length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Admission Number"
      });
    }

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

    const admission = await findAdmission(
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

    const availabilityError = checkAdmissionAvailability(admission);

    if (availabilityError) {
      return res.status(availabilityError.status).json({
        success: false,
        message: availabilityError.message
      });
    }

    const isPinCorrect = await bcrypt.compare(
      String(registrationPIN),
      admission.registrationPinHash
    );

    if (!isPinCorrect) {
      return handleIncorrectPin(
        res,
        admission._id,
        schoolId
      );
    }

    // Recheck admission after PIN verification.
    const now = new Date();

    const currentAdmission = await StudentAdmission.findOne({
      _id: admission._id,
      schoolId,
      isActive: true,
      isClaimed: false,
      failedAttempts: { $lt: MAX_PIN_ATTEMPTS },
      pinExpiresAt: { $gt: now },
      $or: [
        { lockedUntil: null },
        { lockedUntil: { $lte: now } }
      ]
    });

    if (!currentAdmission) {
      return res.status(409).json({
        success: false,
        message: "Admission is no longer available for registration"
      });
    }

    // Check mobile within the same school.
    const existingMobile = await User.findOne({
      schoolId,
      mobile: cleanMobile
    }).select("_id");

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
  let session = null;

  try {
    const schoolId = getSchoolId(req);

    const input = validateRegistrationInput(req.body);

    if (input.error) {
      return res.status(400).json({
        success: false,
        message: input.error
      });
    }

    const {
      cleanAdmissionNumber,
      cleanMobile,
      registrationPIN,
      password,
      firebaseIdToken
    } = input;

    if (!password || !firebaseIdToken) {
      return res.status(400).json({
        success: false,
        message: "Password and Firebase verification token are required"
      });
    }

    if (String(password).length < 8 || String(password).length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password must contain 8 to 128 characters"
      });
    }

    if (String(firebaseIdToken).length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Invalid Firebase verification token"
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    // ====================================
    // FIREBASE OTP VERIFICATION
    // ====================================

    const decodedToken = await auth.verifyIdToken(
      String(firebaseIdToken)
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

    // ====================================
    // ADMISSION AND PIN VALIDATION
    // ====================================

    const admission = await findAdmission(
      schoolId,
      cleanAdmissionNumber
    );

    const availabilityError = checkAdmissionAvailability(admission);

    if (availabilityError) {
      return res.status(availabilityError.status).json({
        success: false,
        message: availabilityError.message
      });
    }

    const isPinCorrect = await bcrypt.compare(
      registrationPIN,
      admission.registrationPinHash
    );

    if (!isPinCorrect) {
      return handleIncorrectPin(
        res,
        admission._id,
        schoolId
      );
    }

    // ====================================
    // PASSWORD HASHING
    // ====================================

    const hashedPassword = await bcrypt.hash(
      String(password),
      12
    );

    // ====================================
    // TRANSACTION: RESERVE + CREATE USER
    // ====================================

    session = await mongoose.startSession();

    let createdStudent = null;

    await session.withTransaction(async () => {
      const now = new Date();

      // Recheck duplicate admission/mobile inside transaction.
      const existingUser = await User.findOne({
        schoolId,
        $or: [
          { admissionNumber: cleanAdmissionNumber },
          { mobile: cleanMobile }
        ]
      }).session(session).select("_id");

      if (existingUser) {
        const error = new Error(
          "Admission Number or Mobile Number is already registered"
        );
        error.statusCode = 409;
        throw error;
      }

      // Atomically reserve admission.
      const reservedAdmission = await StudentAdmission.findOneAndUpdate(
        {
          _id: admission._id,
          schoolId,
          isActive: true,
          isClaimed: false,
          failedAttempts: { $lt: MAX_PIN_ATTEMPTS },
          pinExpiresAt: { $gt: now },
          $or: [
            { lockedUntil: null },
            { lockedUntil: { $lte: now } }
          ]
        },
        {
          $set: {
            isClaimed: true,
            claimedBy: new mongoose.Types.ObjectId(),
            failedAttempts: 0,
            lockedUntil: null
          }
        },
        {
          new: true,
          session
        }
      );

      if (!reservedAdmission) {
        const error = new Error(
          "Admission is already claimed or unavailable"
        );
        error.statusCode = 409;
        throw error;
      }

      const studentId = reservedAdmission.claimedBy;

      const studentData = {
        _id: studentId,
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
      };

      const students = await User.create(
        [studentData],
        { session }
      );

      createdStudent = students[0];
    });

    // Transaction has committed successfully.
    if (!createdStudent) {
      throw new Error("Student creation could not be confirmed");
    }

    // ====================================
    // GENERATE JWT AFTER COMMIT
    // ====================================

    const token = jwt.sign(
      {
        userId: createdStudent._id.toString(),
        role: createdStudent.role,
        schoolId: createdStudent.schoolId.toString()
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(201).json({
      success: true,
      message: "Student registration successful",
      token,
      student: {
        id: createdStudent._id,
        name: createdStudent.name,
        admissionNumber: createdStudent.admissionNumber,
        mobile: createdStudent.mobile,
        role: createdStudent.role,
        schoolId: createdStudent.schoolId,
        classId: createdStudent.classId,
        sectionId: createdStudent.sectionId,
        streamId: createdStudent.streamId
      }
    });

  } catch (error) {
    console.error("Student registration error:", error);

    if (error.statusCode === 409 || error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Admission Number or Mobile Number is already registered, or admission is unavailable"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Student registration failed"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  verifyStudentAdmission,
  registerStudent
};
