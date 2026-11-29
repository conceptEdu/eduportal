
const mongoose = require("mongoose");

const MCQ = require("../models/MCQ");
const Chapter = require("../models/Chapter");
const Result = require("../models/Result");

// =====================================
// HELPERS
// =====================================

const isValidId = (id) => mongoose.isValidObjectId(id);

const getSchoolId = (req) => req.schoolId;

const canManageMCQ = (mcq, user) => {
  if (!mcq || !user) return false;

  if (user.role === "admin") return true;

  return (
    user.role === "teacher" &&
    mcq.createdBy &&
    String(mcq.createdBy) === String(user.userId)
  );
};

const validateMCQData = (data, isUpdate = false) => {
  if (!isUpdate) {
    if (!data.chapterId || !isValidId(data.chapterId)) {
      return "Valid Chapter ID is required.";
    }

    if (
      typeof data.question !== "string" ||
      !data.question.trim()
    ) {
      return "Question is required.";
    }

    if (
      !Array.isArray(data.options) ||
      data.options.length !== 4 ||
      data.options.some(
        option =>
          typeof option !== "string" ||
          !option.trim()
      )
    ) {
      return "Exactly 4 non-empty options are required.";
    }

    if (
      !Number.isInteger(data.correctAnswer) ||
      data.correctAnswer < 0 ||
      data.correctAnswer > 3
    ) {
      return "Correct answer must be between 0 and 3.";
    }
  }

  if (
    isUpdate &&
    data.chapterId !== undefined &&
    !isValidId(data.chapterId)
  ) {
    return "Invalid Chapter ID.";
  }

  if (
    isUpdate &&
    data.question !== undefined &&
    (
      typeof data.question !== "string" ||
      !data.question.trim()
    )
  ) {
    return "Question cannot be empty.";
  }

  if (
    isUpdate &&
    data.options !== undefined &&
    (
      !Array.isArray(data.options) ||
      data.options.length !== 4 ||
      data.options.some(
        option =>
          typeof option !== "string" ||
          !option.trim()
      )
    )
  ) {
    return "Exactly 4 non-empty options are required.";
  }

  if (
    isUpdate &&
    data.correctAnswer !== undefined &&
    (
      !Number.isInteger(data.correctAnswer) ||
      data.correctAnswer < 0 ||
      data.correctAnswer > 3
    )
  ) {
    return "Correct answer must be between 0 and 3.";
  }

  if (
    data.language !== undefined &&
    !["Hindi", "English"].includes(data.language)
  ) {
    return "Language must be Hindi or English.";
  }

  if (
    data.displayOrder !== undefined &&
    (
      !Number.isInteger(data.displayOrder) ||
      data.displayOrder < 1
    )
  ) {
    return "Display order must be a positive integer.";
  }

  if (
    data.explanation !== undefined &&
    typeof data.explanation !== "string"
  ) {
    return "Explanation must be text.";
  }

  return null;
};

// Verify Chapter belongs to current school
const verifyChapter = async (chapterId, schoolId) => {
  return Chapter.findOne({
    _id: chapterId,
    schoolId,
    isActive: true
  });
};

// =====================================
// 1. STUDENT: GET PUBLISHED MCQs
// =====================================

exports.getPublishedMCQs = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { chapterId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    if (!isValidId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID."
      });
    }

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found."
      });
    }

    const mcqs = await MCQ.find({
      schoolId,
      chapterId,
      isPublished: true
    })
      .select("question options language displayOrder")
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: mcqs.length,
      data: mcqs
    });

  } catch (error) {
    console.error("Get Published MCQs:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch MCQs."
    });
  }
};

// =====================================
// 2. TEACHER / ADMIN: MANAGE MCQs
// =====================================

exports.getManageMCQs = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    const filter = { schoolId };

    if (req.query.chapterId) {
      if (!isValidId(req.query.chapterId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Chapter ID."
        });
      }

      const chapter = await verifyChapter(
        req.query.chapterId,
        schoolId
      );

      if (!chapter) {
        return res.status(404).json({
          success: false,
          message: "Chapter not found."
        });
      }

      filter.chapterId = req.query.chapterId;
    }

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const mcqs = await MCQ.find(filter)
      .populate({
        path: "chapterId",
        select: "title",
        match: { schoolId }
      })
      .sort({ createdAt: -1 })
      .lean();

    const validMCQs = mcqs.filter(
      mcq => mcq.chapterId
    );

    return res.status(200).json({
      success: true,
      total: validMCQs.length,
      data: validMCQs
    });

  } catch (error) {
    console.error("Manage MCQs:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch MCQs."
    });
  }
};

// =====================================
// 3. CREATE MCQ
// =====================================

exports.createMCQ = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    const errorMessage = validateMCQData(req.body);

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    if (!isValidId(req.user.userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user identity."
      });
    }

    const {
      chapterId,
      question,
      options,
      correctAnswer,
      explanation,
      language,
      displayOrder
    } = req.body;

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found in this school."
      });
    }

    const mcq = await MCQ.create({
      schoolId,
      chapterId,
      question: question.trim(),
      options: options.map(option => option.trim()),
      correctAnswer,
      explanation,
      language,
      displayOrder,
      createdBy: req.user.userId
    });

    return res.status(201).json({
      success: true,
      message: "MCQ created successfully.",
      data: mcq
    });

  } catch (error) {
    console.error("Create MCQ:", error);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to create MCQ."
    });
  }
};

// =====================================
// 4. UPDATE MCQ
// =====================================

exports.updateMCQ = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { mcqId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    if (!isValidId(mcqId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid MCQ ID."
      });
    }

    const mcq = await MCQ.findOne({
      _id: mcqId,
      schoolId
    });

    if (!mcq) {
      return res.status(404).json({
        success: false,
        message: "MCQ not found."
      });
    }

    if (!canManageMCQ(mcq, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this MCQ."
      });
    }

    const errorMessage = validateMCQData(req.body, true);

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    if (req.body.chapterId !== undefined) {
      const chapter = await verifyChapter(
        req.body.chapterId,
        schoolId
      );

      if (!chapter) {
        return res.status(404).json({
          success: false,
          message: "Chapter not found in this school."
        });
      }
    }

    const allowedFields = [
      "chapterId",
      "question",
      "options",
      "correctAnswer",
      "explanation",
      "language",
      "displayOrder"
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        mcq[field] =
          field === "question"
            ? req.body[field].trim()
            : field === "options"
              ? req.body[field].map(option => option.trim())
              : req.body[field];
      }
    });

    await mcq.save();

    return res.status(200).json({
      success: true,
      message: "MCQ updated successfully.",
      data: mcq
    });

  } catch (error) {
    console.error("Update MCQ:", error);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to update MCQ."
    });
  }
};

// =====================================
// 5. PUBLISH / UNPUBLISH MCQ
// =====================================

exports.togglePublishMCQ = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { mcqId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    if (!isValidId(mcqId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid MCQ ID."
      });
    }

    const mcq = await MCQ.findOne({
      _id: mcqId,
      schoolId
    });

    if (!mcq) {
      return res.status(404).json({
        success: false,
        message: "MCQ not found."
      });
    }

    if (!canManageMCQ(mcq, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized."
      });
    }

    mcq.isPublished = !mcq.isPublished;

    await mcq.save();

    return res.status(200).json({
      success: true,
      message: mcq.isPublished
        ? "MCQ published successfully."
        : "MCQ unpublished successfully.",
      data: mcq
    });

  } catch (error) {
    console.error("Toggle Publish MCQ:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update MCQ publication status."
    });
  }
};

// =====================================
// 6. DELETE MCQ
// =====================================

exports.deleteMCQ = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { mcqId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    if (!isValidId(mcqId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid MCQ ID."
      });
    }

    const mcq = await MCQ.findOne({
      _id: mcqId,
      schoolId
    });

    if (!mcq) {
      return res.status(404).json({
        success: false,
        message: "MCQ not found."
      });
    }

    if (!canManageMCQ(mcq, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Not authorized."
      });
    }

    await mcq.deleteOne();

    return res.status(200).json({
      success: true,
      message: "MCQ deleted successfully."
    });

  } catch (error) {
    console.error("Delete MCQ:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete MCQ."
    });
  }
};

// =====================================
// 7. STUDENT: SUBMIT QUIZ AND SAVE RESULT
// =====================================

exports.submitQuiz = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const studentId = req.user && req.user.userId;

    const {
      chapterId,
      answers,
      timeTakenSeconds = 0
    } = req.body;

    // School validation
    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing."
      });
    }

    // Student validation
    if (!studentId || !isValidId(studentId)) {
      return res.status(401).json({
        success: false,
        message: "Valid student login is required."
      });
    }

    // Chapter validation
    if (!chapterId || !isValidId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Chapter ID is required."
      });
    }

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found."
      });
    }

    // Answers validation
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: "Answers must be an array."
      });
    }

    if (
      !Number.isInteger(timeTakenSeconds) ||
      timeTakenSeconds < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid time taken."
      });
    }

    // Validate submitted answer format
    if (
      answers.some(item =>
        !item ||
        !isValidId(item.questionId) ||
        !Number.isInteger(item.selectedAnswer) ||
        item.selectedAnswer < -1 ||
        item.selectedAnswer > 3
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID or selected answer."
      });
    }

    // Prevent duplicate question IDs
    const submittedIds = answers.map(
      item => String(item.questionId)
    );

    if (new Set(submittedIds).size !== submittedIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate question answers are not allowed."
      });
    }

    // Fetch ALL published MCQs of this chapter
    const mcqs = await MCQ.find({
      schoolId,
      chapterId,
      isPublished: true
    })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    if (mcqs.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No published questions found."
      });
    }

    // Ensure submitted question IDs belong to this chapter
    const mcqMap = new Map(
      mcqs.map(mcq => [
        mcq._id.toString(),
        mcq
      ])
    );

    for (const item of answers) {
      if (!mcqMap.has(String(item.questionId))) {
        return res.status(400).json({
          success: false,
          message: "Invalid question or question does not belong to this chapter."
        });
      }
    }

    // Map submitted answers
    const submittedAnswerMap = new Map(
      answers.map(item => [
        String(item.questionId),
        item.selectedAnswer
      ])
    );

    let correctAnswers = 0;
    let wrongAnswers = 0;
    let unanswered = 0;

    const savedAnswers = [];
    const responseResults = [];

    // Calculate result for every published question
    for (const mcq of mcqs) {
      const mcqId = mcq._id.toString();

      const selectedOption =
        submittedAnswerMap.has(mcqId)
          ? submittedAnswerMap.get(mcqId)
          : -1;

      const isCorrect =
        selectedOption !== -1 &&
        selectedOption === mcq.correctAnswer;

      if (selectedOption === -1) {
        unanswered++;
      } else if (isCorrect) {
        correctAnswers++;
      } else {
        wrongAnswers++;
      }

      // Data saved in Result collection
      savedAnswers.push({
        mcqId: mcq._id,
        selectedOption,
        isCorrect
      });

      // Response sent to student
      responseResults.push({
        questionId: mcq._id,
        question: mcq.question,
        options: mcq.options,
        selectedAnswer: selectedOption,
        correctAnswer: mcq.correctAnswer,
        isCorrect,
        explanation: mcq.explanation
      });
    }

    const totalQuestions = mcqs.length;
    const attempted = correctAnswers + wrongAnswers;

    const percentage = Number(
      ((correctAnswers / totalQuestions) * 100).toFixed(2)
    );

    // Save permanent result in MongoDB
    const savedResult = await Result.create({
      schoolId,
      studentId,
      chapterId,
      answers: savedAnswers,
      totalQuestions,
      correctAnswers,
      wrongAnswers,
      unanswered,
      percentage,
      timeTakenSeconds
    });

    return res.status(200).json({
      success: true,
      message: "Quiz submitted and result saved successfully.",

      result: {
        resultId: savedResult._id,
        schoolId: savedResult.schoolId,
        studentId: savedResult.studentId,
        chapterId: savedResult.chapterId,
        totalQuestions,
        attempted,
        correct: correctAnswers,
        incorrect: wrongAnswers,
        unanswered,
        score: correctAnswers,
        percentage,
        timeTakenSeconds,
        results: responseResults,
        submittedAt: savedResult.createdAt
      }
    });

  } catch (error) {
    console.error("Submit Quiz:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to submit quiz."
    });
  }
};
