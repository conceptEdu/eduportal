
const mongoose = require("mongoose");
const Chapter = require("../models/Chapter");

// Common error response
const handleError = (res, error) => {
  console.error("Curriculum Chapter Error:", error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "यह Chapter पहले से मौजूद है। Chapter Number या Subject Key जाँचें।"
    });
  }

  return res.status(500).json({
    success: false,
    message: "Server error",
    error: error.message
  });
};

// CREATE CHAPTER
const createCurriculumChapter = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      academicSession = process.env.CURRICULUM_SESSION || "2026-27",
      classNumber,
      stream = null,
      subjectKey,
      subjectName,
      title,
      chapterNumber,
      book = null,
      description = "",
      isActive = true
    } = req.body;

    if (
      !classNumber ||
      !subjectKey ||
      !subjectName ||
      !title ||
      !chapterNumber
    ) {
      return res.status(400).json({
        success: false,
        message: "Class, Subject Key, Subject Name, Chapter Title और Chapter Number जरूरी हैं।"
      });
    }

    const classValue = Number(classNumber);
    const chapterValue = Number(chapterNumber);

    if (![9, 10, 11, 12].includes(classValue)) {
      return res.status(400).json({
        success: false,
        message: "Class केवल 9, 10, 11 या 12 हो सकती है।"
      });
    }

    if (!Number.isInteger(chapterValue) || chapterValue < 1) {
      return res.status(400).json({
        success: false,
        message: "Chapter Number कम से कम 1 होना चाहिए।"
      });
    }

    const normalizedStream =
      classValue <= 10 ? null : stream;

    if (
      classValue >= 11 &&
      !["Arts", "Science", "Commerce"].includes(normalizedStream)
    ) {
      return res.status(400).json({
        success: false,
        message: "Class 11 और 12 के लिए सही Stream चुनें।"
      });
    }

    const chapter = await Chapter.create({
      state: String(state).trim(),
      board: String(board).trim(),
      academicSession: String(academicSession).trim(),
      classNumber: classValue,
      stream: normalizedStream,
      subjectKey: String(subjectKey).trim().toUpperCase(),
      subjectName: String(subjectName).trim(),
      title: String(title).trim(),
      chapterNumber: chapterValue,
      book,
      description,
      isActive
    });

    return res.status(201).json({
      success: true,
      message: "Chapter successfully created.",
      data: chapter
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ALL CHAPTERS
const getCurriculumChapters = async (req, res) => {
  try {
    const filter = {};

    const {
      state,
      board,
      academicSession,
      classNumber,
      stream,
      subjectKey,
      isActive
    } = req.query;

    if (state) filter.state = state;
    if (board) filter.board = board;
    if (academicSession) filter.academicSession = academicSession;

    if (classNumber) {
      const classValue = Number(classNumber);

      if (![9, 10, 11, 12].includes(classValue)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class Number"
        });
      }

      filter.classNumber = classValue;
    }

    if (stream) filter.stream = stream;

    if (subjectKey) {
      filter.subjectKey = String(subjectKey).trim().toUpperCase();
    }

    if (isActive !== undefined) {
      if (!["true", "false"].includes(isActive)) {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false"
        });
      }

      filter.isActive = isActive === "true";
    }

    const chapters = await Chapter.find(filter)
      .sort({
        classNumber: 1,
        stream: 1,
        subjectKey: 1,
        chapterNumber: 1
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: chapters.length,
      data: chapters
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CHAPTER
const updateCurriculumChapter = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    const allowedFields = [
      "state",
      "board",
      "academicSession",
      "classNumber",
      "stream",
      "subjectKey",
      "subjectName",
      "title",
      "chapterNumber",
      "book",
      "description",
      "isActive"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.classNumber !== undefined) {
      updates.classNumber = Number(updates.classNumber);

      if (![9, 10, 11, 12].includes(updates.classNumber)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Class Number"
        });
      }
    }

    const finalClassNumber =
      updates.classNumber !== undefined
        ? updates.classNumber
        : null;

    if (finalClassNumber !== null) {
      if (finalClassNumber <= 10) {
        updates.stream = null;
      } else if (
        updates.stream !== undefined &&
        !["Arts", "Science", "Commerce"].includes(updates.stream)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid Stream"
        });
      }
    }

    if (updates.subjectKey !== undefined) {
      updates.subjectKey = String(updates.subjectKey)
        .trim()
        .toUpperCase();
    }

    if (updates.chapterNumber !== undefined) {
      updates.chapterNumber = Number(updates.chapterNumber);

      if (
        !Number.isInteger(updates.chapterNumber) ||
        updates.chapterNumber < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid Chapter Number"
        });
      }
    }

    const chapter = await Chapter.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chapter successfully updated.",
      data: chapter
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE CHAPTER
const deleteCurriculumChapter = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    const chapter = await Chapter.findByIdAndDelete(id);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chapter successfully deleted."
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ACTIVATE / DEACTIVATE CHAPTER
const updateCurriculumChapterStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false"
      });
    }

    const chapter = await Chapter.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Chapter activated successfully."
        : "Chapter deactivated successfully.",
      data: chapter
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  createCurriculumChapter,
  getCurriculumChapters,
  updateCurriculumChapter,
  deleteCurriculumChapter,
  updateCurriculumChapterStatus
};
