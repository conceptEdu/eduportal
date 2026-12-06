
const GlobalSubject = require("../models/GlobalSubject");

const getErrorMessage = (error) => {
  if (error.code === 11000) {
    return "इस Class और Stream में यह Subject Code पहले से मौजूद है।";
  }
  return null;
};

const validateSubjectGroup = (classNumber, stream) => {
  if (![9, 10, 11, 12].includes(Number(classNumber))) {
    return "Class केवल 9, 10, 11 या 12 हो सकती है।";
  }

  if ([9, 10].includes(Number(classNumber)) && stream !== "General") {
    return "Class 9 और 10 के लिए General Stream चुनें।";
  }

  if (
    [11, 12].includes(Number(classNumber)) &&
    !["Arts", "Science", "Commerce"].includes(stream)
  ) {
    return "Class 11 और 12 के लिए Arts, Science या Commerce चुनें।";
  }

  return null;
};

// CREATE GLOBAL SUBJECT
const createGlobalSubject = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      academicSession = "2026-27",
      classNumber = 9,
      stream = "General",
      name,
      subjectCode
    } = req.body;

    if (!name?.trim() || !subjectCode?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject Name और Subject Code अनिवार्य हैं।"
      });
    }

    const validationError = validateSubjectGroup(
      classNumber,
      stream
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const subject = await GlobalSubject.create({
      state: state.trim(),
      board: board.trim(),
      academicSession: academicSession.trim(),
      classNumber: Number(classNumber),
      stream,
      name: name.trim(),
      subjectCode: subjectCode.trim().toUpperCase(),
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Global Subject सफलतापूर्वक बनाया गया।",
      data: subject
    });

  } catch (error) {
    console.error("Create Global Subject:", error);

    const message = getErrorMessage(error);

    return res.status(message ? 409 : 500).json({
      success: false,
      message: message || "Global Subject बनाने में समस्या हुई।"
    });
  }
};

// GET GLOBAL SUBJECTS
const getGlobalSubjects = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      academicSession = "2026-27",
      classNumber,
      stream,
      status
    } = req.query;

    const filter = {
      state,
      board,
      academicSession
    };

    if (classNumber) {
      filter.classNumber = Number(classNumber);
    }

    if (stream) {
      filter.stream = stream;
    }

    if (status === "active") {
      filter.isActive = true;
    } else if (status === "inactive") {
      filter.isActive = false;
    }

    const subjects = await GlobalSubject.find(filter)
      .sort({ classNumber: 1, stream: 1, name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });

  } catch (error) {
    console.error("Get Global Subjects:", error);

    return res.status(500).json({
      success: false,
      message: "Global Subjects लोड नहीं हो सके।"
    });
  }
};

// UPDATE GLOBAL SUBJECT
const updateGlobalSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, subjectCode } = req.body;

    if (!name?.trim() || !subjectCode?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject Name और Subject Code अनिवार्य हैं।"
      });
    }

    const subject = await GlobalSubject.findByIdAndUpdate(
      id,
      {
        $set: {
          name: name.trim(),
          subjectCode: subjectCode.trim().toUpperCase()
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Global Subject नहीं मिला।"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Global Subject अपडेट हो गया।",
      data: subject
    });

  } catch (error) {
    console.error("Update Global Subject:", error);

    const message = getErrorMessage(error);

    return res.status(message ? 409 : 500).json({
      success: false,
      message: message || "Subject Update नहीं हो सका।"
    });
  }
};

// ACTIVATE / DEACTIVATE
const updateGlobalSubjectStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Valid isActive status अनिवार्य है।"
      });
    }

    const subject = await GlobalSubject.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Global Subject नहीं मिला।"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Subject Activate हो गया।"
        : "Subject Deactivate हो गया।",
      data: subject
    });

  } catch (error) {
    console.error("Update Global Subject Status:", error);

    return res.status(500).json({
      success: false,
      message: "Subject Status Update नहीं हो सका।"
    });
  }
};

module.exports = {
  createGlobalSubject,
  getGlobalSubjects,
  updateGlobalSubject,
  updateGlobalSubjectStatus
};
