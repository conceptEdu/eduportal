
const Class = require("../models/Class");

// GET /api/classes
const getClasses = async (req, res) => {
  try {
    // Validate School ID
    if (!req.schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification is required"
      });
    }

    // Fetch active classes only from current school
    const classes = await Class.find({
      schoolId: req.schoolId,
      isActive: true
    })
      .sort({ classNumber: 1 })
      .select("classNumber name hasStreams");

    return res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });

  } catch (error) {
    console.error("Get Classes Error:", error);

    return res.status(500).json({
      success: false,
      message: "Classes प्राप्त नहीं हो सकीं",
      error: error.message
    });
  }
};

module.exports = { getClasses };
