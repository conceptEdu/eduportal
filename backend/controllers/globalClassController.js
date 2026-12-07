
const mongoose = require("mongoose");
const GlobalClass = require("../models/GlobalClass");

// Validate MongoDB ID
const isValidId = (id) => mongoose.isValidObjectId(id);

// Validate State and Board
const validateCurriculum = (state, board) => {
  return (
    typeof state === "string" &&
    state.trim().length >= 2 &&
    typeof board === "string" &&
    board.trim().length >= 2
  );
};

// GET GLOBAL CLASSES
// GET /api/super-admin/global-classes
const getGlobalClasses = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      status
    } = req.query;

    if (!validateCurriculum(state, board)) {
      return res.status(400).json({
        success: false,
        message: "Valid State और Board आवश्यक हैं"
      });
    }

    const filter = {
      state: state.trim(),
      board: board.trim()
    };

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const classes = await GlobalClass.find(filter)
      .sort({ classNumber: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });

  } catch (error) {
    console.error("Get Global Classes Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Classes प्राप्त नहीं हो सकीं"
    });
  }
};

// CREATE GLOBAL CLASS
// POST /api/super-admin/global-classes
const createGlobalClass = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      classNumber,
      name,
      hasStreams = false
    } = req.body;

    if (!validateCurriculum(state, board)) {
      return res.status(400).json({
        success: false,
        message: "Valid State और Board आवश्यक हैं"
      });
    }

    const number = Number(classNumber);

    if (!Number.isInteger(number) || number < 1 || number > 12) {
      return res.status(400).json({
        success: false,
        message: "Class Number 1 से 12 के बीच होना चाहिए"
      });
    }

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Class Name 2 से 50 characters का होना चाहिए"
      });
    }

    if (typeof hasStreams !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "hasStreams boolean होना चाहिए"
      });
    }

    const newClass = await GlobalClass.create({
      state: state.trim(),
      board: board.trim(),
      classNumber: number,
      name: name.trim(),
      hasStreams,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Global Class सफलतापूर्वक बनाई गई",
      data: newClass
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "इस State और Board में यह Class पहले से मौजूद है"
      });
    }

    console.error("Create Global Class Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Class नहीं बनाई जा सकी"
    });
  }
};

// UPDATE GLOBAL CLASS
// PUT /api/super-admin/global-classes/:id
const updateGlobalClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { state, board, classNumber, name, hasStreams } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Class ID"
      });
    }

    const updateData = {};

    if (state !== undefined || board !== undefined) {
      const current = await GlobalClass.findById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Global Class नहीं मिली"
        });
      }

      const nextState = state === undefined ? current.state : state;
      const nextBoard = board === undefined ? current.board : board;

      if (!validateCurriculum(nextState, nextBoard)) {
        return res.status(400).json({
          success: false,
          message: "Valid State और Board आवश्यक हैं"
        });
      }

      updateData.state = nextState.trim();
      updateData.board = nextBoard.trim();
    }

    if (classNumber !== undefined) {
      const number = Number(classNumber);

      if (!Number.isInteger(number) || number < 1 || number > 12) {
        return res.status(400).json({
          success: false,
          message: "Class Number 1 से 12 के बीच होना चाहिए"
        });
      }

      updateData.classNumber = number;
    }

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Class Name 2 से 50 characters का होना चाहिए"
        });
      }

      updateData.name = name.trim();
    }

    if (hasStreams !== undefined) {
      if (typeof hasStreams !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "hasStreams boolean होना चाहिए"
        });
      }

      updateData.hasStreams = hasStreams;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Update के लिए कोई valid field नहीं दी गई"
      });
    }

    const updatedClass = await GlobalClass.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedClass) {
      return res.status(404).json({
        success: false,
        message: "Global Class नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Global Class Update हो गई",
      data: updatedClass
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "इस State और Board में यह Class पहले से मौजूद है"
      });
    }

    console.error("Update Global Class Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Class Update नहीं हो सकी"
    });
  }
};

// ACTIVATE / DEACTIVATE GLOBAL CLASS
// PATCH /api/super-admin/global-classes/:id/status
const updateGlobalClassStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Class ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive boolean होना चाहिए"
      });
    }

    const updatedClass = await GlobalClass.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!updatedClass) {
      return res.status(404).json({
        success: false,
        message: "Global Class नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Global Class Activate हो गई"
        : "Global Class Deactivate हो गई",
      data: updatedClass
    });

  } catch (error) {
    console.error("Global Class Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Class Status Update नहीं हो सका"
    });
  }
};

module.exports = {
  getGlobalClasses,
  createGlobalClass,
  updateGlobalClass,
  updateGlobalClassStatus
};
