
const mongoose = require("mongoose");
const Note = require("../models/Note");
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
// 1. GET PUBLISHED NOTES BY CHAPTER
// Student API
// =====================================

const getNotesByChapter = async (req, res) => {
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

    const notes = await Note.find({
      schoolId,
      chapterId,
      isPublished: true
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notes.length,
      data: notes
    });

  } catch (error) {
    console.error("Notes Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notes"
    });
  }
};

// =====================================
// 2. GET NOTES FOR TEACHER DASHBOARD
// =====================================

const getManageNotes = async (req, res) => {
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

    const notes = await Note.find(filter)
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

    const validNotes = notes.filter(
      note => note.chapterId && note.createdBy
    );

    return res.status(200).json({
      success: true,
      count: validNotes.length,
      data: validNotes
    });

  } catch (error) {
    console.error("Manage Notes Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notes"
    });
  }
};

// =====================================
// 3. CREATE NOTE
// =====================================

const createNote = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    const {
      title,
      chapterId,
      language,
      content
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim() ||
      !chapterId
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, Chapter ID and Content are required"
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
        message: "Chapter not found in this school"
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

    const note = await Note.create({
      schoolId,
      title: title.trim(),
      chapterId,
      language: language || "Hindi",
      content: content.trim(),
      createdBy: req.user.userId,
      isPublished: false
    });

    return res.status(201).json({
      success: true,
      message: "Note created successfully as Draft",
      data: note
    });

  } catch (error) {
    console.error("Create Note Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to create note"
    });
  }
};

// =====================================
// 4. UPDATE NOTE
// =====================================

const updateNote = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { noteId } = req.params;
    const { title, content, language, chapterId } = req.body;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(noteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Note ID"
      });
    }

    const filter = {
      _id: noteId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const note = await Note.findOne(filter);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found or access denied"
      });
    }

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        !title.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty"
        });
      }

      note.title = title.trim();
    }

    if (content !== undefined) {
      if (
        typeof content !== "string" ||
        !content.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Content cannot be empty"
        });
      }

      note.content = content.trim();
    }

    if (language !== undefined) {
      if (!["Hindi", "English"].includes(language)) {
        return res.status(400).json({
          success: false,
          message: "Invalid language"
        });
      }

      note.language = language;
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

      note.chapterId = chapterId;
    }

    await note.save();

    return res.status(200).json({
      success: true,
      message: "Note updated successfully",
      data: note
    });

  } catch (error) {
    console.error("Update Note Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Unable to update note"
    });
  }
};

// =====================================
// 5. PUBLISH / UNPUBLISH NOTE
// =====================================

const togglePublishNote = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { noteId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(noteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Note ID"
      });
    }

    const filter = {
      _id: noteId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const note = await Note.findOne(filter);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found or access denied"
      });
    }

    note.isPublished = !note.isPublished;

    await note.save();

    return res.status(200).json({
      success: true,
      message: note.isPublished
        ? "Note published successfully"
        : "Note unpublished successfully",
      data: note
    });

  } catch (error) {
    console.error("Publish Note Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to change publish status"
    });
  }
};

// =====================================
// 6. DELETE NOTE
// =====================================

const deleteNote = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { noteId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is missing"
      });
    }

    if (!isValidId(noteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Note ID"
      });
    }

    const filter = {
      _id: noteId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const note = await Note.findOneAndDelete(filter);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found or access denied"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Note deleted successfully"
    });

  } catch (error) {
    console.error("Delete Note Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete note"
    });
  }
};

module.exports = {
  getNotesByChapter,
  getManageNotes,
  createNote,
  updateNote,
  togglePublishNote,
  deleteNote
};
