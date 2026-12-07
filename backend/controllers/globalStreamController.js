
const mongoose = require("mongoose");
const GlobalClass = require("../models/GlobalClass");
const GlobalStream = require("../models/GlobalStream");

const isValidId = (id) => mongoose.isValidObjectId(id);

const validStreamName = (name) => {
  const allowed = ["Arts", "Science", "Commerce"];
  const normalized = String(name || "").trim();

  return allowed.includes(normalized) ? normalized : null;
};

// GET /api/super-admin/global-streams
const getGlobalStreams = async (req, res) => {
  try {
    const {
      state = "Jharkhand",
      board = "JAC",
      globalClassId,
      status
    } = req.query;

    const classFilter = {
      state: String(state).trim(),
      board: String(board).trim(),
      isActive: true,
      hasStreams: true
    };

    if (globalClassId) {
      if (!isValidId(globalClassId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Global Class ID"
        });
      }

      classFilter._id = globalClassId;
    }

    const classes = await GlobalClass.find(classFilter).select("_id");

    const classIds = classes.map((item) => item._id);

    const filter = {
      globalClassId: { $in: classIds }
    };

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const streams = await GlobalStream.find(filter)
      .populate("globalClassId", "classNumber name state board")
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: streams.length,
      data: streams
    });

  } catch (error) {
    console.error("Get Global Streams Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Streams प्राप्त नहीं हो सकीं"
    });
  }
};

// CREATE GLOBAL STREAM
// POST /api/super-admin/global-streams
const createGlobalStream = async (req, res) => {
  try {
    const { globalClassId, name } = req.body;
    const normalizedName = validStreamName(name);

    if (!globalClassId || !normalizedName) {
      return res.status(400).json({
        success: false,
        message: "Global Class और valid Stream Name आवश्यक हैं"
      });
    }

    if (!isValidId(globalClassId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Class ID"
      });
    }

    const selectedClass = await GlobalClass.findOne({
      _id: globalClassId,
      isActive: true,
      hasStreams: true
    });

    if (!selectedClass) {
      return res.status(404).json({
        success: false,
        message: "Active Global Class with Streams नहीं मिली"
      });
    }

    const stream = await GlobalStream.create({
      globalClassId: selectedClass._id,
      name: normalizedName,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Global Stream सफलतापूर्वक बनाई गई",
      data: stream
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "यह Stream इस Global Class में पहले से मौजूद है"
      });
    }

    console.error("Create Global Stream Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Stream नहीं बनाई जा सकी"
    });
  }
};

// UPDATE GLOBAL STREAM
// PUT /api/super-admin/global-streams/:id
const updateGlobalStream = async (req, res) => {
  try {
    const { id } = req.params;
    const { globalClassId, name } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Stream ID"
      });
    }

    const updateData = {};

    if (globalClassId !== undefined) {
      if (!isValidId(globalClassId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Global Class ID"
        });
      }

      const selectedClass = await GlobalClass.findOne({
        _id: globalClassId,
        isActive: true,
        hasStreams: true
      });

      if (!selectedClass) {
        return res.status(404).json({
          success: false,
          message: "Active Global Class with Streams नहीं मिली"
        });
      }

      updateData.globalClassId = selectedClass._id;
    }

    if (name !== undefined) {
      const normalizedName = validStreamName(name);

      if (!normalizedName) {
        return res.status(400).json({
          success: false,
          message: "Invalid Stream Name"
        });
      }

      updateData.name = normalizedName;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Update के लिए कोई valid field नहीं दी गई"
      });
    }

    const stream = await GlobalStream.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!stream) {
      return res.status(404).json({
        success: false,
        message: "Global Stream नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Global Stream Update हो गई",
      data: stream
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "यह Stream इस Global Class में पहले से मौजूद है"
      });
    }

    console.error("Update Global Stream Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Stream Update नहीं हो सकी"
    });
  }
};

// ACTIVATE / DEACTIVATE GLOBAL STREAM
// PATCH /api/super-admin/global-streams/:id/status
const updateGlobalStreamStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Global Stream ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive boolean होना चाहिए"
      });
    }

    const stream = await GlobalStream.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!stream) {
      return res.status(404).json({
        success: false,
        message: "Global Stream नहीं मिली"
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Global Stream Activate हो गई"
        : "Global Stream Deactivate हो गई",
      data: stream
    });

  } catch (error) {
    console.error("Global Stream Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Global Stream Status Update नहीं हो सका"
    });
  }
};

module.exports = {
  getGlobalStreams,
  createGlobalStream,
  updateGlobalStream,
  updateGlobalStreamStatus
};
