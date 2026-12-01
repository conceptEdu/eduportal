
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

const getPagination = (query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 50);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1000000
  ) {
    throw new Error("Invalid page number");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Limit must be between 1 and 100");
  }

  return { page, limit };
};

const getStatusFilter = (status) => {
  const value = status || "active";

  if (!["active", "inactive", "all"].includes(value)) {
    throw new Error(
      "Invalid status. Use active, inactive or all"
    );
  }

  return value;
};

const getActiveFilter = (status) => {
  if (status === "active") return true;
  if (status === "inactive") return false;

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
    throw new Error(
      "Invalid or inactive section for selected class"
    );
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
      throw new Error(
        "Invalid or inactive stream for selected class"
      );
    }
  } else if (streamId) {
    throw new Error(
      "Stream is not applicable for this class"
    );
  }

  return {
    classId: selectedClass._id,
    sectionId: selectedSection._id,
    streamId: selectedStream?._id || null
  };
};

// ==========================================
// BUILD STUDENT FILTER
// ==========================================

const buildStudentFilter = ({
  schoolId,
  status,
  classId,
  sectionId,
  streamId,
  search,
  assignedSections = null,
  recordType
}) => {
  const filter = {
    schoolId
  };

  if (recordType === "registered") {
    filter.role = "student";
  } else {
    filter.isClaimed = false;
  }

  const activeValue = getActiveFilter(status);

  if (activeValue !== null) {
    filter.isActive = activeValue;
  }

  if (classId) filter.classId = classId;
  if (sectionId) filter.sectionId = sectionId;
  if (streamId) filter.streamId = streamId;

  if (assignedSections) {
    filter.$or = assignedSections;
  }

  if (search) {
    const regex = new RegExp(
      escapeRegex(search),
      "i"
    );

    const searchCondition = recordType === "registered"
      ? {
          $or: [
            { name: regex },
            { admissionNumber: regex }
          ]
        }
      : {
          $or: [
            { studentName: regex },
            { admissionNumber: regex }
          ]
        };

    filter.$and = [
      ...(filter.$and || []),
      searchCondition
    ];
  }

  return filter;
};

// ==========================================
// BUILD DATABASE AGGREGATION
// Registered + Pending
// ==========================================

const buildStudentPipeline = ({
  userFilter,
  admissionFilter,
  page,
  limit,
  schoolId
}) => {
  const skip = (page - 1) * limit;

  return [
    {
      $match: userFilter
    },

    {
      $project: {
        _id: 1,
        recordType: { $literal: "registered" },
        name: "$name",
        admissionNumber: "$admissionNumber",
        mobile: { $ifNull: ["$mobile", ""] },
        classId: 1,
        sectionId: 1,
        streamId: 1,
        isActive: 1,
        createdAt: 1,
        registrationStatus: {
          $literal: "Registered"
        }
      }
    },

    {
      $unionWith: {
        coll: StudentAdmission.collection.name,
        pipeline: [
          {
            $match: admissionFilter
          },
          {
            $project: {
              _id: 1,
              recordType: {
                $literal: "pending"
              },
              name: "$studentName",
              admissionNumber: "$admissionNumber",
              mobile: {
                $literal: ""
              },
              classId: 1,
              sectionId: 1,
              streamId: 1,
              isActive: 1,
              createdAt: 1,
              registrationStatus: {
                $literal: "Pending"
              }
            }
          }
        ]
      }
    },

    {
      $sort: {
        name: 1,
        _id: 1
      }
    },

    {
      $facet: {
        metadata: [
          {
            $count: "total"
          }
        ],

        data: [
          {
            $skip: skip
          },
          {
            $limit: limit
          },

          {
            $lookup: {
              from: Class.collection.name,
              localField: "classId",
              foreignField: "_id",
              as: "classData"
            }
          },

          {
            $lookup: {
              from: Section.collection.name,
              localField: "sectionId",
              foreignField: "_id",
              as: "sectionData"
            }
          },

          {
            $lookup: {
              from: Stream.collection.name,
              localField: "streamId",
              foreignField: "_id",
              as: "streamData"
            }
          },

          {
            $addFields: {
              classId: {
                $ifNull: [
                  { $arrayElemAt: ["$classData", 0] },
                  null
                ]
              },

              sectionId: {
                $ifNull: [
                  { $arrayElemAt: ["$sectionData", 0] },
                  null
                ]
              },

              streamId: {
                $ifNull: [
                  { $arrayElemAt: ["$streamData", 0] },
                  null
                ]
              }
            }
          },

          {
            $project: {
              _id: 1,
              recordType: 1,
              name: 1,
              admissionNumber: 1,
              mobile: 1,
              classId: {
                _id: "$classId._id",
                name: "$classId.name",
                classNumber: "$classId.classNumber"
              },
              sectionId: {
                _id: "$sectionId._id",
                name: "$sectionId.name"
              },
              streamId: {
                $cond: [
                  { $ne: ["$streamId", null] },
                  {
                    _id: "$streamId._id",
                    name: "$streamId.name"
                  },
                  null
                ]
              },
              isActive: 1,
              createdAt: 1,
              registrationStatus: 1
            }
          }
        ]
      }
    },

    {
      $project: {
        total: {
          $ifNull: [
            { $arrayElemAt: ["$metadata.total", 0] },
            0
          ]
        },
        data: 1
      }
    }
  ];
};

// ==========================================
// FETCH COMBINED STUDENTS
// Database-level Pagination
// ==========================================

const fetchCombinedStudents = async (
  userFilter,
  admissionFilter,
  page,
  limit,
  schoolId
) => {
  const pipeline = buildStudentPipeline({
    userFilter,
    admissionFilter,
    page,
    limit,
    schoolId
  });

  const result = await User.aggregate(pipeline).allowDiskUse(true);

  const output = result[0] || {
    total: 0,
    data: []
  };

  return {
    total: output.total,
    page,
    limit,
    totalPages: Math.ceil(output.total / limit),
    data: output.data
  };
};

// ==========================================
// 1. GET ALL STUDENTS
// Admin only
// ==========================================

const getAllStudents = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!isValidId(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school identification"
      });
    }

    const {
      classId,
      sectionId,
      streamId,
      search,
      status
    } = req.query;

    for (const id of [classId, sectionId, streamId]) {
      if (id && !isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class, Section or Stream ID"
        });
      }
    }

    if (
      search !== undefined &&
      (
        typeof search !== "string" ||
        search.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Search must not exceed 100 characters"
      });
    }

    const selectedStatus = getStatusFilter(status);
    const { page, limit } = getPagination(req.query);

    const schoolObjectId = new mongoose.Types.ObjectId(
      String(schoolId)
    );

    const filters = {
      schoolId: schoolObjectId,
      status: selectedStatus,
      classId: classId
        ? new mongoose.Types.ObjectId(classId)
        : null,
      sectionId: sectionId
        ? new mongoose.Types.ObjectId(sectionId)
        : null,
      streamId: streamId
        ? new mongoose.Types.ObjectId(streamId)
        : null,
      search: search ? search.trim() : ""
    };

    const userFilter = buildStudentFilter({
      ...filters,
      recordType: "registered"
    });

    const admissionFilter = buildStudentFilter({
      ...filters,
      recordType: "pending"
    });

    const result = await fetchCombinedStudents(
      userFilter,
      admissionFilter,
      page,
      limit,
      schoolObjectId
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

    if (error.message.startsWith("Invalid")) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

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

    if (!isValidId(schoolId) || !isValidId(teacherId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school or teacher identification"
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
      classId,
      sectionId,
      streamId
    } = req.query;

    for (const id of [classId, sectionId, streamId]) {
      if (id && !isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class, Section or Stream ID"
        });
      }
    }

    if (
      search !== undefined &&
      (
        typeof search !== "string" ||
        search.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Search must not exceed 100 characters"
      });
    }

    const { page, limit } = getPagination(req.query);

    const schoolObjectId = new mongoose.Types.ObjectId(
      String(schoolId)
    );

    const extraFilters = {
      schoolId: schoolObjectId,
      status: "active",
      classId: classId
        ? new mongoose.Types.ObjectId(classId)
        : null,
      sectionId: sectionId
        ? new mongoose.Types.ObjectId(sectionId)
        : null,
      streamId: streamId
        ? new mongoose.Types.ObjectId(streamId)
        : null,
      search: search ? search.trim() : "",
      assignedSections
    };

    const userFilter = buildStudentFilter({
      ...extraFilters,
      recordType: "registered"
    });

    const admissionFilter = buildStudentFilter({
      ...extraFilters,
      recordType: "pending"
    });

    const result = await fetchCombinedStudents(
      userFilter,
      admissionFilter,
      page,
      limit,
      schoolObjectId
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

    if (error.message.startsWith("Invalid")) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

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
        .select(
          "name admissionNumber mobile classId sectionId streamId isActive"
        )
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
        .select(
          "studentName admissionNumber classId sectionId streamId isActive pinExpiresAt"
        )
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
  let session;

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

    let cleanMobile = "";

    if (type === "registered") {
      cleanMobile = String(mobile || "").replace(/\D/g, "");

      if (!/^[0-9]{10}$/.test(cleanMobile)) {
        return res.status(400).json({
          success: false,
          message:
            "Registered student requires a valid 10-digit mobile number"
        });
      }
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      if (type === "registered") {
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

      } else {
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
      }
    });

    return res.status(200).json({
      success: true,
      message: "Student updated successfully"
    });

  } catch (error) {
    console.error("Update Student Error:", error);

    const knownErrors = {
      STUDENT_NOT_FOUND: [
        404,
        "Student record not found"
      ],
      ADMISSION_LINK_NOT_FOUND: [
        409,
        "Student admission link is missing"
      ],
      DUPLICATE_MOBILE: [
        409,
        "Mobile number already exists in this school"
      ]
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
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// 5. ACTIVATE / DEACTIVATE STUDENT
// ==========================================

const updateStudentStatus = async (req, res) => {
  let session;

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

    session = await mongoose.startSession();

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
    if (session) {
      await session.endSession();
    }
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
