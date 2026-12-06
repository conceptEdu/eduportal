
const mongoose = require("mongoose");

const User = require("../models/User");
const StudentAdmission = require("../models/StudentAdmission");
const Subject = require("../models/Subject");

// ==========================================
// COMMON HELPERS
// ==========================================

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const getSchoolId = (req) => {
  if (!req.schoolId) {
    throw new Error("School identification is required");
  }

  return req.schoolId;
};

const normalizeRecordType = (value) => {
  if (value === "registered" || value === "pending") {
    return value;
  }

  return null;
};

// ==========================================
// GET STUDENT RECORD
// ==========================================

const findStudentRecord = async (
  { id, recordType, schoolId },
  session = null
) => {
  let student;

  if (recordType === "pending") {
    let query = StudentAdmission.findOne({
      _id: id,
      schoolId,
      isClaimed: false
    });

    if (session) query = query.session(session);

    student = await query;

    if (!student) {
      throw new Error("STUDENT_NOT_FOUND");
    }

    return {
      student,
      admission: student
    };
  }

  let userQuery = User.findOne({
    _id: id,
    schoolId,
    role: "student"
  });

  if (session) userQuery = userQuery.session(session);

  student = await userQuery;

  if (!student) {
    throw new Error("STUDENT_NOT_FOUND");
  }

  let admissionQuery = StudentAdmission.findOne({
    schoolId,
    claimedBy: student._id,
    isClaimed: true
  });

  if (session) {
    admissionQuery = admissionQuery.session(session);
  }

  const admission = await admissionQuery;

  if (!admission) {
    throw new Error("ADMISSION_LINK_NOT_FOUND");
  }

  return {
    student,
    admission
  };
};

// ==========================================
// VALIDATE SELECTED SUBJECTS
// ==========================================

const validateSelectedSubjects = async ({
  subjectIds,
  schoolId,
  classId,
  streamId,
  session
}) => {
  if (!Array.isArray(subjectIds)) {
    throw new Error("SUBJECTS_MUST_BE_ARRAY");
  }

  if (subjectIds.length > 20) {
    throw new Error("TOO_MANY_SUBJECTS");
  }

  for (const id of subjectIds) {
    if (!isValidId(id)) {
      throw new Error("INVALID_SUBJECT_ID");
    }
  }

  const uniqueIds = [...new Set(subjectIds.map(String))];

  if (uniqueIds.length !== subjectIds.length) {
    throw new Error("DUPLICATE_SUBJECTS");
  }

  if (uniqueIds.length === 0) {
    return [];
  }

  const subjects = await Subject.find({
    _id: {
      $in: uniqueIds
    },
    schoolId,
    classId,
    streamId: streamId || null,
    isActive: true
  })
    .select("_id name key classId streamId")
    .session(session);

  if (subjects.length !== uniqueIds.length) {
    throw new Error("INVALID_SUBJECT_SELECTION");
  }

  // Mathematics and Biology cannot be selected together
  const selectedKeys = subjects.map((subject) =>
    String(subject.key || "").trim().toUpperCase()
  );

  if (
    selectedKeys.includes("MAT") &&
    selectedKeys.includes("BIO")
  ) {
    throw new Error("MAT_BIO_CONFLICT");
  }

  return subjects.map((subject) => subject._id);
};

// ==========================================
// 1. GET STUDENT SUBJECTS
// Admin only
// ==========================================

const getStudentSubjects = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { id, recordType } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const type = normalizeRecordType(recordType);

    if (!type) {
      return res.status(400).json({
        success: false,
        message: "Invalid student record type"
      });
    }

    const { student } = await findStudentRecord({
      id,
      recordType: type,
      schoolId
    });

    const selectedSubjects = await Subject.find({
      _id: {
        $in: student.selectedSubjects || []
      },
      schoolId
    })
      .select("name key icon description")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Student subjects fetched successfully",
      data: {
        studentId: student._id,
        studentName:
          type === "pending" ? student.studentName : student.name,
        recordType: type,
        classId: student.classId,
        sectionId: student.sectionId,
        streamId: student.streamId,
        selectedSubjects
      }
    });

  } catch (error) {
    console.error("Get Student Subjects Error:", error);

    if (error.message === "STUDENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Student record not found"
      });
    }

    if (error.message === "ADMISSION_LINK_NOT_FOUND") {
      return res.status(409).json({
        success: false,
        message: "Student admission link is missing"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to fetch student subjects"
    });
  }
};

// ==========================================
// 2. ASSIGN / UPDATE STUDENT SUBJECTS
// Admin only
// ==========================================

const assignStudentSubjects = async (req, res) => {
  let session;

  try {
    const schoolId = getSchoolId(req);
    const { id, recordType } = req.params;
    const { subjectIds } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const type = normalizeRecordType(recordType);

    if (!type) {
      return res.status(400).json({
        success: false,
        message: "Invalid student record type"
      });
    }

    session = await mongoose.startSession();

    let savedSubjectIds = [];

    await session.withTransaction(async () => {
      const { student, admission } = await findStudentRecord(
        {
          id,
          recordType: type,
          schoolId
        },
        session
      );

      const selectedSubjectIds = await validateSelectedSubjects({
        subjectIds,
        schoolId,
        classId: student.classId,
        streamId: student.streamId,
        session
      });

      student.selectedSubjects = selectedSubjectIds;
      admission.selectedSubjects = selectedSubjectIds;

      await student.save({ session });
      await admission.save({ session });

      savedSubjectIds = selectedSubjectIds;
    });

    const selectedSubjects = await Subject.find({
      _id: {
        $in: savedSubjectIds
      },
      schoolId
    })
      .select("name key icon description")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Student subjects saved successfully",
      data: {
        studentId: id,
        recordType: type,
        selectedSubjects
      }
    });

  } catch (error) {
    console.error("Assign Student Subjects Error:", error);

    const errors = {
      STUDENT_NOT_FOUND: [
        404,
        "Student record not found"
      ],
      ADMISSION_LINK_NOT_FOUND: [
        409,
        "Student admission link is missing"
      ],
      SUBJECTS_MUST_BE_ARRAY: [
        400,
        "subjectIds must be an array"
      ],
      TOO_MANY_SUBJECTS: [
        400,
        "Maximum 20 subjects can be selected"
      ],
      INVALID_SUBJECT_ID: [
        400,
        "Invalid subject ID"
      ],
      DUPLICATE_SUBJECTS: [
        400,
        "Duplicate subjects are not allowed"
      ],
      INVALID_SUBJECT_SELECTION: [
        400,
        "One or more subjects are invalid, inactive or do not belong to this student's class and stream"
      ],
      MAT_BIO_CONFLICT: [
        400,
        "Mathematics and Biology cannot be selected together"
      ]
    };

    if (errors[error.message]) {
      const [status, message] = errors[error.message];

      return res.status(status).json({
        success: false,
        message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to save student subjects"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  getStudentSubjects,
  assignStudentSubjects
};
