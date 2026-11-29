
const mongoose = require("mongoose");
const SubjectiveQA = require("../models/SubjectiveQA");
const Chapter = require("../models/Chapter");

// =====================================
// HELPERS
// =====================================

const getSchoolId = (req) => req.schoolId;

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const verifyChapter = async (chapterId, schoolId) => {
  return Chapter.findOne({
    _id: chapterId,
    schoolId,
    isActive: true
  });
};

// =====================================
// 1. GET PUBLISHED Q&A BY CHAPTER
// Student API
// =====================================

const getQAByChapter = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { chapterId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found"
      });
    }

    const questions = await SubjectiveQA.find({
      schoolId,
      chapterId,
      isPublished: true
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: questions.length,
      data: questions
    });

  } catch (error) {
    console.error("Get Q&A Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch questions"
    });
  }
};

// =====================================
// 2. GET Q&A MANAGEMENT LIST
// =====================================

const getManageQA = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    const filter = { schoolId };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const questions = await SubjectiveQA.find(filter)
      .populate({
        path: "chapterId",
        select: "title chapterNumber",
        match: { schoolId }
      })
      .populate({
        path: "createdBy",
        select: "name email",
        match: { schoolId }
      })
      .sort({ createdAt: -1 })
      .lean();

    const validQuestions = questions.filter(
      item => item.chapterId && item.createdBy
    );

    return res.status(200).json({
      success: true,
      count: validQuestions.length,
      data: validQuestions
    });

  } catch (error) {
    console.error("Manage Q&A Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch questions"
    });
  }
};

// =====================================
// 3. CREATE Q&A
// =====================================

const createQA = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    const {
      chapterId,
      question,
      answer,
      language
    } = req.body;

    if (
      !chapterId ||
      typeof question !== "string" ||
      !question.trim() ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Chapter, Question and Answer are required"
      });
    }

    if (!isValidId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID"
      });
    }

    if (
      language &&
      !["Hindi", "English"].includes(language)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid language"
      });
    }

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found in this school"
      });
    }

    const newQA = await SubjectiveQA.create({
      schoolId,
      chapterId,
      question: question.trim(),
      answer: answer.trim(),
      language: language || "Hindi",
      createdBy: req.user.userId,
      isPublished: false
    });

    return res.status(201).json({
      success: true,
      message: "Question created successfully as Draft",
      data: newQA
    });

  } catch (error) {
    console.error("Create Q&A Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to create question"
    });
  }
};

// =====================================
// 4. UPDATE Q&A
// =====================================

const updateQA = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { qaId } = req.params;
    const { question, answer, language, chapterId } = req.body;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(qaId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Q&A ID"
      });
    }

    const filter = {
      _id: qaId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const qa = await SubjectiveQA.findOne(filter);

    if (!qa) {
      return res.status(404).json({
        success: false,
        message: "Question not found or access denied"
      });
    }

    if (question !== undefined) {
      if (
        typeof question !== "string" ||
        !question.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Question cannot be empty"
        });
      }

      qa.question = question.trim();
    }

    if (answer !== undefined) {
      if (
        typeof answer !== "string" ||
        !answer.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Answer cannot be empty"
        });
      }

      qa.answer = answer.trim();
    }

    if (language !== undefined) {
      if (!["Hindi", "English"].includes(language)) {
        return res.status(400).json({
          success: false,
          message: "Invalid language"
        });
      }

      qa.language = language;
    }

    if (chapterId !== undefined) {
      if (!isValidId(chapterId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Chapter ID"
        });
      }

      const chapter = await verifyChapter(
        chapterId,
        schoolId
      );

      if (!chapter) {
        return res.status(404).json({
          success: false,
          message: "Chapter not found in this school"
        });
      }

      qa.chapterId = chapterId;
    }

    await qa.save();

    return res.status(200).json({
      success: true,
      message: "Question updated successfully",
      data: qa
    });

  } catch (error) {
    console.error("Update Q&A Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to update question"
    });
  }
};

// =====================================
// 5. PUBLISH / UNPUBLISH Q&A
// =====================================

const togglePublishQA = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { qaId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(qaId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Q&A ID"
      });
    }

    const filter = {
      _id: qaId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const qa = await SubjectiveQA.findOne(filter);

    if (!qa) {
      return res.status(404).json({
        success: false,
        message: "Question not found or access denied"
      });
    }

    qa.isPublished = !qa.isPublished;

    await qa.save();

    return res.status(200).json({
      success: true,
      message: qa.isPublished
        ? "Question published successfully"
        : "Question unpublished successfully",
      data: qa
    });

  } catch (error) {
    console.error("Publish Q&A Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to change publish status"
    });
  }
};

// =====================================
// 6. DELETE Q&A
// =====================================

const deleteQA = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { qaId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(qaId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Q&A ID"
      });
    }

    const filter = {
      _id: qaId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const qa = await SubjectiveQA.findOneAndDelete(filter);

    if (!qa) {
      return res.status(404).json({
        success: false,
        message: "Question not found or access denied"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully"
    });

  } catch (error) {
    console.error("Delete Q&A Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete question"
    });
  }
};

module.exports = {
  getQAByChapter,
  getManageQA,
  createQA,
  updateQA,
  togglePublishQA,
  deleteQA
};
