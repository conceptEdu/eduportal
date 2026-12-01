
const mongoose = require("mongoose");

const User = require("../models/User");
const StudentAdmission = require("../models/StudentAdmission");
const TeacherAssignment = require("../models/TeacherAssignment");
const Class = require("../models/Class");
const Section = require("../models/Section");
const Stream = require("../models/Stream");

// ==========================================
// COMMON HELPERS
// ==========================================

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidId = (value) =>
  mongoose.Types.ObjectId.isValid(value);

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
// VALIDATE CLASS, SECTION AND STREAM
// ==========================================

const validateAcademicPlacement = async (
  schoolId,
  { classId, sectionId, streamId },
  session = null
) => {
  if (!classId || !sectionId) {
    throw new Error("Class and Section are required");
  }

  if (
    !isValidId(classId) ||
    !isValidId(sectionId) ||
    (streamId && !isValidId(streamId))
  ) {
    throw new Error("Invalid Class, Section or Stream ID");
  }

  let classQuery = Class.findOne({
    _id: classId,
    schoolId,
    isActive: true
  });

  if (session) classQuery = classQuery.session(session);

  const selectedClass = await classQuery;

  if (!selectedClass) {
    throw new Error("Invalid or inactive class");
  }

  let sectionQuery = Section.findOne({
    _id: sectionId,
    schoolId,
    classId: selectedClass._id,
    isActive: true
  });

  if (session) sectionQuery = sectionQuery.session(session);

  const selectedSection = await sectionQuery;

  if (!selectedSection) {
    throw new Error("Invalid or inactive section for selected class");
  }

  let selectedStream = null;

  if (selectedClass.hasStreams) {
    if (!streamId) {
      throw new Error("Stream is required for this class");
    }

    let streamQuery = Stream.findOne({
      _id: streamId,
      schoolId,
      classId: selectedClass._id,
      isActive: true
    });

    if (session) streamQuery = streamQuery.session(session);

    selectedStream = await streamQuery;

    if (!selectedStream) {
      throw new Error("Invalid or inactive stream for selected class");
    }
  } else if (streamId) {
    throw new Error("Stream is not applicable for this class");
  }

  return {
    classId: selectedClass._id,
    sectionId: selectedSection._id,
    streamId: selectedStream?._id || null
  };
};

// ==========================================
// FETCH COMBINED STUDENTS
// Registered + Pending
// ==========================================

const fetchCombinedStudents = async (
  userFilter,
  admissionFilter,
  page,
  limit
) => {
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 50));

  const [registeredStudents, pendingStudents] = await Promise.all([
    User.find(userFilter)
      .select("name admissionNumber mobile classId sectionId streamId")
      .populate("classId", "name classNumber")
      .populate("sectionId", "name")
      .populate("streamId", "name")
      .lean(),

    StudentAdmission.find(admissionFilter)
      .select("admissionNumber studentName classId sectionId streamId isClaimed")
      .populate("classId", "name classNumber")
      .populate("sectionId", "name")
      .populate("streamId", "name")
      .lean()
  ]);

  const combined = registeredStudents.map((student) => ({
    _id: student._id,
    recordType: "registered",
    name: student.name,
    admissionNumber: student.admissionNumber,
    mobile: student.mobile || "",
    classId: student.classId,
    sectionId: student.sectionId,
    streamId: student.streamId,
    registrationStatus: "Registered"
  }));

  const registeredNumbers = new Set(
    registeredStudents
      .map((student) =>
        String(student.admissionNumber || "").trim().toUpperCase()
      )
      .filter(Boolean)
  );

  for (const admission of pendingStudents) {
    const admissionNumber = String(
      admission.admissionNumber || ""
    ).trim().toUpperCase();

    if (
      admission.isClaimed === false &&
      !registeredNumbers.has(admissionNumber)
    ) {
      combined.push({
        _id: admission._id,
        recordType: "pending",
        name: admission.studentName,
        admissionNumber: admission.admissionNumber,
        mobile: "",
        classId: admission.classId,
        sectionId: admission.sectionId,
        streamId: admission.streamId,
        registrationStatus: "Pending"
      });

      registeredNumbers.add(admissionNumber);
    }
  }

  combined.sort((a, b) =>
    (a.name || "").localeCompare(b.name || "")
  );

  const total = combined.length;
  const startIndex = (pageNumber - 1) * pageSize;

  return {
    total,
    page: pageNumber,
    limit: pageSize,
    totalPages: Math.ceil(total / pageSize),
    data: combined.slice(startIndex, startIndex + pageSize)
  };
};

// ==========================================
// 1. GET ALL STUDENTS
// Admin and Teacher
// ==========================================

const getAllStudents = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    const {
      classId,
      sectionId,
      streamId,
      search,
      page = 1,
      limit = 50
    } = req.query;

    if (!isValidId(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school identification"
      });
    }

    for (const id of [classId, sectionId, streamId]) {
      if (id && !isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class, Section or Stream ID"
        });
      }
    }

    const userFilter = {
      schoolId,
      role: "student",
      isActive: true
    };

    const admissionFilter = {
      schoolId,
      isActive: true,
      isClaimed: false
    };

    if (classId) {
      userFilter.classId = classId;
      admissionFilter.classId = classId;
    }

    if (sectionId) {
      userFilter.sectionId = sectionId;
      admissionFilter.sectionId = sectionId;
    }

    if (streamId) {
      userFilter.streamId = streamId;
      admissionFilter.streamId = streamId;
    }

    if (search && String(search).trim()) {
      const searchRegex = new RegExp(
        escapeRegex(String(search).trim()),
        "i"
      );

      userFilter.$and = [{
        $or: [
          { name: searchRegex },
          { admissionNumber: searchRegex }
        ]
      }];

      admissionFilter.$or = [
        { studentName: searchRegex },
        { admissionNumber: searchRegex }
      ];
    }

    const result = await fetchCombinedStudents(
      userFilter,
      admissionFilter,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      message: "Student list fetched successfully",
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages
      },
      data: result.data
    });

  } catch (error) {
    console.error("Get All Students Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch student list"
    });
  }
};

// ==========================================
// 2. GET STUDENTS OF ASSIGNED CLASSES
// Teacher only
// ==========================================

const getMyClassStudents = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const teacherId = req.user.userId;

    if (!teacherId) {
      return res.status(400).json({
        success: false,
        message: "Teacher identification is missing"
      });
    }

    const assignments = await TeacherAssignment.find({
      schoolId,
      teacherId,
      isActive: true
    })
      .select("classId sectionId")
      .lean();

    if (!assignments.length) {
      return res.status(200).json({
        success: true,
        message: "No class or section assigned",
        pagination: {
          total: 0,
          page: 1,
          limit: 50,
          totalPages: 0
        },
        data: []
      });
    }

    const assignedSections = assignments.map((item) => ({
      classId: item.classId,
      sectionId: item.sectionId
    }));

    const {
      search,
      page = 1,
      limit = 50
    } = req.query;

    const userFilter = {
      schoolId,
      role: "student",
      isActive: true,
      $or: assignedSections
    };

    const admissionFilter = {
      schoolId,
      isActive: true,
      isClaimed: false,
      $or: assignedSections
    };

    if (search && String(search).trim()) {
      const searchRegex = new RegExp(
        escapeRegex(String(search).trim()),
        "i"
      );

      userFilter.$and = [{
        $or: [
          { name: searchRegex },
          { admissionNumber: searchRegex }
        ]
      }];

      admissionFilter.$and = [{
        $or: [
          { studentName: searchRegex },
          { admissionNumber: searchRegex }
        ]
      }];
    }

    const result = await fetchCombinedStudents(
      userFilter,
      admissionFilter,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      message: "Assigned class students fetched successfully",
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages
      },
      data: result.data
    });

  } catch (error) {
    console.error("Get My Class Students Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch assigned students"
    });
  }
};

// ==========================================
// 3. GET ONE STUDENT
// recordType: registered / pending
// ==========================================

const getStudentById = async (req, res) => {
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

    let student;

    if (type === "registered") {
      student = await User.findOne({
        _id: id,
        schoolId,
        role: "student"
      })
        .select("name admissionNumber mobile classId sectionId streamId isActive")
        .populate("classId", "name classNumber")
        .populate("sectionId", "name")
        .populate("streamId", "name")
        .lean();

      if (student) {
        student.registrationStatus = "Registered";
      }

    } else {
      student = await StudentAdmission.findOne({
        _id: id,
        schoolId,
        isClaimed: false
      })
        .select("studentName admissionNumber classId sectionId streamId isActive pinExpiresAt")
        .populate("classId", "name classNumber")
        .populate("sectionId", "name")
        .populate("streamId", "name")
        .lean();

      if (student) {
        student.name = student.studentName;
        student.registrationStatus = "Pending";
        delete student.studentName;
      }
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student details fetched successfully",
      data: {
        ...student,
        recordType: type
      }
    });

  } catch (error) {
    console.error("Get Student By ID Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch student details"
    });
  }
};

// ==========================================
// 4. UPDATE STUDENT
// Pending and Registered
// ==========================================

const updateStudent = async (req, res) => {
  const session = await mongoose.startSession();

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

    const {
      name,
      classId,
      sectionId,
      streamId,
      mobile
    } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({
        success: false,
        message: "Student name is required"
      });
    }

    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Student name must contain 2 to 100 characters"
      });
    }

    if (type === "registered") {
      const cleanMobile = String(mobile || "").replace(/\D/g, "");

      if (!/^[0-9]{10}$/.test(cleanMobile)) {
        return res.status(400).json({
          success: false,
          message: "Registered student requires a valid 10-digit mobile number"
        });
      }

      await session.withTransaction(async () => {
        const student = await User.findOne({
          _id: id,
          schoolId,
          role: "student"
        }).session(session);

        if (!student) {
          throw new Error("STUDENT_NOT_FOUND");
        }

        const admission = await StudentAdmission.findOne({
          schoolId,
          claimedBy: student._id,
          isClaimed: true
        }).session(session);

        if (!admission) {
          throw new Error("ADMISSION_LINK_NOT_FOUND");
        }

        const placement = await validateAcademicPlacement(
          schoolId,
          { classId, sectionId, streamId },
          session
        );

        const duplicateMobile = await User.findOne({
          schoolId,
          role: "student",
          mobile: cleanMobile,
          _id: { $ne: student._id }
        }).session(session);

        if (duplicateMobile) {
          throw new Error("DUPLICATE_MOBILE");
        }

        student.name = cleanName;
        student.mobile = cleanMobile;
        student.classId = placement.classId;
        student.sectionId = placement.sectionId;
        student.streamId = placement.streamId;

        admission.studentName = cleanName;
        admission.classId = placement.classId;
        admission.sectionId = placement.sectionId;
        admission.streamId = placement.streamId;

        await student.save({ session });
        await admission.save({ session });
      });

    } else {
      await session.withTransaction(async () => {
        const admission = await StudentAdmission.findOne({
          _id: id,
          schoolId,
          isClaimed: false
        }).session(session);

        if (!admission) {
          throw new Error("STUDENT_NOT_FOUND");
        }

        const placement = await validateAcademicPlacement(
          schoolId,
          { classId, sectionId, streamId },
          session
        );

        admission.studentName = cleanName;
        admission.classId = placement.classId;
        admission.sectionId = placement.sectionId;
        admission.streamId = placement.streamId;

        await admission.save({ session });
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student updated successfully"
    });

  } catch (error) {
    console.error("Update Student Error:", error);

    const knownErrors = {
      STUDENT_NOT_FOUND: [404, "Student record not found"],
      ADMISSION_LINK_NOT_FOUND: [409, "Student admission link is missing"],
      DUPLICATE_MOBILE: [409, "Mobile number already exists in this school"]
    };

    if (knownErrors[error.message]) {
      const [status, message] = knownErrors[error.message];

      return res.status(status).json({
        success: false,
        message
      });
    }

    if (
      error.message.includes("Invalid") ||
      error.message.includes("required") ||
      error.message.includes("not applicable")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate student information is not allowed"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update student"
    });

  } finally {
    await session.endSession();
  }
};

// ==========================================
// 5. ACTIVATE / DEACTIVATE STUDENT
// ==========================================

const updateStudentStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const schoolId = getSchoolId(req);
    const { id, recordType } = req.params;
    const { isActive } = req.body;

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

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false"
      });
    }

    await session.withTransaction(async () => {
      if (type === "pending") {
        const admission = await StudentAdmission.findOne({
          _id: id,
          schoolId,
          isClaimed: false
        }).session(session);

        if (!admission) {
          throw new Error("STUDENT_NOT_FOUND");
        }

        admission.isActive = isActive;

        await admission.save({ session });

      } else {
        const student = await User.findOne({
          _id: id,
          schoolId,
          role: "student"
        }).session(session);

        if (!student) {
          throw new Error("STUDENT_NOT_FOUND");
        }

        const admission = await StudentAdmission.findOne({
          schoolId,
          claimedBy: student._id,
          isClaimed: true
        }).session(session);

        if (!admission) {
          throw new Error("ADMISSION_LINK_NOT_FOUND");
        }

        student.isActive = isActive;
        admission.isActive = isActive;

        await student.save({ session });
        await admission.save({ session });
      }
    });

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Student activated successfully"
        : "Student deactivated successfully"
    });

  } catch (error) {
    console.error("Update Student Status Error:", error);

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
      message: "Unable to update student status"
    });

  } finally {
    await session.endSession();
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  getAllStudents,
  getMyClassStudents,
  getStudentById,
  updateStudent,
  updateStudentStatus
};
