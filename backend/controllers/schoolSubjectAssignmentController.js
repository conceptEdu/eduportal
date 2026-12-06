
const mongoose = require("mongoose");

const School = require("../models/School");
const Class = require("../models/Class");
const Section = require("../models/Section");
const Stream = require("../models/Stream");
const GlobalSubject = require("../models/GlobalSubject");
const SchoolSubject = require("../models/SchoolSubject");

const CURRICULUM = {
  state: "Jharkhand",
  board: "JAC",
  academicSession: process.env.CURRICULUM_SESSION || "2026-27"
};

// =====================================
// COMMON HELPERS
// =====================================

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const sendError = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message
  });
};

// =====================================
// VALIDATE SCHOOL, CLASS, SECTION, STREAM
// =====================================

const getAssignmentContext = async ({
  schoolId,
  classId,
  sectionId,
  streamId
}) => {
  if (
    !isValidId(schoolId) ||
    !isValidId(classId) ||
    !isValidId(sectionId)
  ) {
    throw new Error("INVALID_ID");
  }

  const school = await School.findOne({
    _id: schoolId,
    isActive: true
  }).lean();

  if (!school) {
    throw new Error("SCHOOL_NOT_FOUND");
  }

  const selectedClass = await Class.findOne({
    _id: classId,
    schoolId,
    isActive: true
  }).lean();

  if (!selectedClass) {
    throw new Error("CLASS_NOT_FOUND");
  }

  const section = await Section.findOne({
    _id: sectionId,
    schoolId,
    classId,
    isActive: true
  }).lean();

  if (!section) {
    throw new Error("SECTION_NOT_FOUND");
  }

  let selectedStream = null;
  let streamName = "General";
  let normalizedStreamId = null;

  if ([9, 10].includes(Number(selectedClass.classNumber))) {
    if (streamId && streamId !== "null") {
      throw new Error("STREAM_NOT_ALLOWED");
    }
  } else if ([11, 12].includes(Number(selectedClass.classNumber))) {
    if (!selectedClass.hasStreams || !isValidId(streamId)) {
      throw new Error("STREAM_REQUIRED");
    }

    selectedStream = await Stream.findOne({
      _id: streamId,
      schoolId,
      classId,
      isActive: true
    }).lean();

    if (!selectedStream) {
      throw new Error("STREAM_NOT_FOUND");
    }

    streamName = selectedStream.name;
    normalizedStreamId = selectedStream._id;
  } else {
    throw new Error("INVALID_CLASS");
  }

  return {
    school,
    selectedClass,
    section,
    selectedStream,
    streamName,
    streamId: normalizedStreamId,
    curriculumFilter: {
      ...CURRICULUM,
      classNumber: Number(selectedClass.classNumber),
      stream: streamName,
      isActive: true
    }
  };
};

// =====================================
// COMMON RESPONSE DATA
// =====================================

const getSectionSubjectData = async (context) => {
  const {
    school,
    selectedClass,
    section,
    streamName,
    streamId,
    curriculumFilter
  } = context;

  const [subjects, assignments] = await Promise.all([
    GlobalSubject.find(curriculumFilter)
      .sort({ name: 1 })
      .lean(),

    SchoolSubject.find({
      schoolId: school._id,
      classId: selectedClass._id,
      sectionId: section._id,
      streamId,
      isActive: true
    })
      .select("globalSubjectId")
      .lean()
  ]);

  const selectedIds = assignments.map(
    (item) => String(item.globalSubjectId)
  );

  return {
    curriculum: {
      state: CURRICULUM.state,
      board: CURRICULUM.board,
      academicSession: CURRICULUM.academicSession
    },

    school: {
      _id: school._id,
      name: school.name
    },

    class: {
      _id: selectedClass._id,
      classNumber: selectedClass.classNumber,
      name: selectedClass.name
    },

    section: {
      _id: section._id,
      name: section.name
    },

    stream: streamName,
    streamId,

    subjects: subjects.map((subject) => ({
      ...subject,
      isSelected: selectedIds.includes(String(subject._id))
    })),

    selectedSubjectIds: selectedIds
  };
};

// =====================================
// COMMON SAVE FUNCTION
// =====================================

const saveSectionSubjects = async (context, subjectIds) => {
  if (!Array.isArray(subjectIds)) {
    throw new Error("INVALID_SUBJECT_LIST");
  }

  if (subjectIds.length > 20) {
    throw new Error("TOO_MANY_SUBJECTS");
  }

  const uniqueIds = [...new Set(subjectIds.map(String))];

  if (uniqueIds.length !== subjectIds.length) {
    throw new Error("DUPLICATE_SUBJECTS");
  }

  for (const id of uniqueIds) {
    if (!isValidId(id)) {
      throw new Error("INVALID_SUBJECT_ID");
    }
  }

  const {
    school,
    selectedClass,
    section,
    streamId,
    curriculumFilter
  } = context;

  const validSubjects = uniqueIds.length
    ? await GlobalSubject.find({
        _id: { $in: uniqueIds },
        ...curriculumFilter
      })
        .select("_id")
        .lean()
    : [];

  if (validSubjects.length !== uniqueIds.length) {
    throw new Error("INVALID_SUBJECT_SELECTION");
  }

  const assignmentFilter = {
    schoolId: school._id,
    classId: selectedClass._id,
    sectionId: section._id,
    streamId
  };

  // Deactivate previously selected subjects
  await SchoolSubject.updateMany(
    {
      ...assignmentFilter,
      globalSubjectId: { $nin: uniqueIds }
    },
    {
      $set: { isActive: false }
    }
  );

  // Insert new selections or reactivate existing selections
  if (uniqueIds.length) {
    const operations = uniqueIds.map((globalSubjectId) => ({
      updateOne: {
        filter: {
          ...assignmentFilter,
          globalSubjectId
        },
        update: {
          $set: {
            isActive: true
          },
          $setOnInsert: {
            ...assignmentFilter,
            globalSubjectId
          }
        },
        upsert: true
      }
    }));

    await SchoolSubject.bulkWrite(operations);
  }

  return getSectionSubjectData(context);
};

// =====================================
// ERROR HANDLER
// =====================================

const handleAssignmentError = (res, error) => {
  console.error("Section Subject Assignment Error:", error);

  const errors = {
    INVALID_ID: [400, "Invalid School, Class or Section ID."],
    SCHOOL_NOT_FOUND: [404, "Active School not found."],
    CLASS_NOT_FOUND: [404, "Active Class not found in this School."],
    SECTION_NOT_FOUND: [404, "Active Section not found in this Class."],
    STREAM_NOT_ALLOWED: [400, "Class 9 और 10 के लिए Stream नहीं चुनें।"],
    STREAM_REQUIRED: [400, "Class 11 और 12 के लिए Stream आवश्यक है।"],
    STREAM_NOT_FOUND: [404, "Active Stream not found in this Class."],
    INVALID_CLASS: [400, "Only Class 9, 10, 11 and 12 are supported."],
    INVALID_SUBJECT_LIST: [400, "Subject IDs की सही List भेजें।"],
    TOO_MANY_SUBJECTS: [400, "एक Section में अधिकतम 20 Subjects चुन सकते हैं।"],
    DUPLICATE_SUBJECTS: [400, "Duplicate Subjects नहीं चुन सकते।"],
    INVALID_SUBJECT_ID: [400, "Invalid Subject ID."],
    INVALID_SUBJECT_SELECTION: [400, "कुछ Subjects इस Class या Stream के लिए मान्य नहीं हैं।"]
  };

  const result = errors[error.message];

  if (result) {
    return sendError(res, result[0], result[1]);
  }

  if (error.code === 11000) {
    return sendError(
      res,
      409,
      "Subject Assignment पहले से मौजूद है। कृपया दोबारा प्रयास करें।"
    );
  }

  return sendError(
    res,
    500,
    "Subject Assignment में समस्या हुई।"
  );
};

// =====================================
// SCHOOL ADMIN APIs
// =====================================

// GET: Own School Section Subjects
const getMySectionSubjects = async (req, res) => {
  try {
    const context = await getAssignmentContext({
      schoolId: req.schoolId,
      classId: req.params.classId,
      sectionId: req.params.sectionId,
      streamId: req.query.streamId
    });

    const data = await getSectionSubjectData(context);

    return res.status(200).json({
      success: true,
      message: "Section Subjects loaded successfully.",
      data
    });

  } catch (error) {
    return handleAssignmentError(res, error);
  }
};

// SAVE: Own School Section Subjects
const updateMySectionSubjects = async (req, res) => {
  try {
    const context = await getAssignmentContext({
      schoolId: req.schoolId,
      classId: req.params.classId,
      sectionId: req.params.sectionId,
      streamId: req.query.streamId
    });

    const data = await saveSectionSubjects(
      context,
      req.body.subjectIds
    );

    return res.status(200).json({
      success: true,
      message: "Section Subjects successfully updated.",
      data
    });

  } catch (error) {
    return handleAssignmentError(res, error);
  }
};

// =====================================
// SUPER ADMIN APIs
// =====================================

// GET: Selected School Section Subjects
const getSchoolSectionSubjects = async (req, res) => {
  try {
    const context = await getAssignmentContext({
      schoolId: req.params.schoolId,
      classId: req.params.classId,
      sectionId: req.params.sectionId,
      streamId: req.query.streamId
    });

    const data = await getSectionSubjectData(context);

    return res.status(200).json({
      success: true,
      message: "School Section Subjects loaded successfully.",
      data
    });

  } catch (error) {
    return handleAssignmentError(res, error);
  }
};

// SAVE: Selected School Section Subjects
const updateSchoolSectionSubjects = async (req, res) => {
  try {
    const context = await getAssignmentContext({
      schoolId: req.params.schoolId,
      classId: req.params.classId,
      sectionId: req.params.sectionId,
      streamId: req.query.streamId
    });

    const data = await saveSectionSubjects(
      context,
      req.body.subjectIds
    );

    return res.status(200).json({
      success: true,
      message: "School Section Subjects successfully updated.",
      data
    });

  } catch (error) {
    return handleAssignmentError(res, error);
  }
};

module.exports = {
  // School Admin
  getMySectionSubjects,
  updateMySectionSubjects,

  // Super Admin
  getSchoolSectionSubjects,
  updateSchoolSectionSubjects
};
