
const mongoose = require("mongoose");
const Video = require("../models/Video");
const Chapter = require("../models/Chapter");

// =====================================
// HELPERS
// =====================================

const getSchoolId = (req) => req.schoolId;

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

// YouTube URL से Video ID निकालना
const getYouTubeVideoId = (url) => {
  try {
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.replace(/^www\./, "");

    let videoId = "";

    if (hostname === "youtu.be") {
      videoId = parsedUrl.pathname.split("/")[1];
    } else if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      } else {
        const parts = parsedUrl.pathname.split("/");

        if (["embed", "shorts", "live"].includes(parts[1])) {
          videoId = parts[2];
        }
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(videoId || "")
      ? videoId
      : null;

  } catch {
    return null;
  }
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
// 1. STUDENT: GET PUBLISHED VIDEOS
// =====================================

exports.getVideosByChapter = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { chapterId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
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

    const videos = await Video.find({
      schoolId,
      chapterId,
      isPublished: true
    })
      .sort({ displayOrder: 1, createdAt: 1 })
      .select("-createdBy");

    return res.status(200).json({
      success: true,
      count: videos.length,
      videos
    });

  } catch (error) {
    console.error("Get Videos Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Videos प्राप्त करने में समस्या हुई।"
    });
  }
};

// =====================================
// 2. TEACHER / ADMIN: MANAGE VIDEOS
// =====================================

exports.getManageVideos = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
      });
    }

    const filter = { schoolId };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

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

    const videos = await Video.find(filter)
      .populate({
        path: "chapterId",
        select: "title",
        match: { schoolId }
      })
      .populate({
        path: "createdBy",
        select: "name",
        match: { schoolId }
      })
      .sort({ createdAt: -1 })
      .lean();

    const validVideos = videos.filter(
      video => video.chapterId && video.createdBy
    );

    return res.status(200).json({
      success: true,
      count: validVideos.length,
      videos: validVideos
    });

  } catch (error) {
    console.error("Manage Videos Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Videos प्राप्त करने में समस्या हुई।"
    });
  }
};

// =====================================
// 3. CREATE VIDEO
// =====================================

exports.createVideo = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
      });
    }

    const {
      title,
      youtubeUrl,
      chapterId,
      description,
      language,
      displayOrder
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof youtubeUrl !== "string" ||
      !youtubeUrl.trim() ||
      !chapterId
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, YouTube URL और Chapter आवश्यक हैं।"
      });
    }

    if (!isValidId(chapterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Chapter ID."
      });
    }

    const youtubeVideoId = getYouTubeVideoId(youtubeUrl);

    if (!youtubeVideoId) {
      return res.status(400).json({
        success: false,
        message: "कृपया सही YouTube Video URL डालें।"
      });
    }

    if (
      language !== undefined &&
      !["Hindi", "English"].includes(language)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid language."
      });
    }

    if (
      displayOrder !== undefined &&
      (
        !Number.isInteger(displayOrder) ||
        displayOrder < 1
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a positive integer."
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text."
      });
    }

    const chapter = await verifyChapter(chapterId, schoolId);

    if (!chapter) {
      return res.status(404).json({
        success: false,
        message: "Chapter not found in this school."
      });
    }

    const video = await Video.create({
      schoolId,
      title: title.trim(),
      youtubeUrl: youtubeUrl.trim(),
      youtubeVideoId,
      chapterId,
      description,
      language: language || "Hindi",
      displayOrder,
      createdBy: req.user.userId,
      isPublished: false
    });

    return res.status(201).json({
      success: true,
      message: "Video सफलतापूर्वक जोड़ा गया।",
      video
    });

  } catch (error) {
    console.error("Create Video Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Video जोड़ने में समस्या हुई।"
    });
  }
};

// =====================================
// 4. UPDATE VIDEO
// =====================================

exports.updateVideo = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { videoId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
      });
    }

    if (!isValidId(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Video ID."
      });
    }

    const filter = {
      _id: videoId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const video = await Video.findOne(filter);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video नहीं मिला या Access denied."
      });
    }

    const {
      title,
      youtubeUrl,
      chapterId,
      description,
      language,
      displayOrder
    } = req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty."
        });
      }

      video.title = title.trim();
    }

    if (chapterId !== undefined) {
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
          message: "Chapter not found in this school."
        });
      }

      video.chapterId = chapterId;
    }

    if (youtubeUrl !== undefined) {
      if (
        typeof youtubeUrl !== "string" ||
        !youtubeUrl.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "YouTube URL cannot be empty."
        });
      }

      const youtubeVideoId = getYouTubeVideoId(youtubeUrl);

      if (!youtubeVideoId) {
        return res.status(400).json({
          success: false,
          message: "कृपया सही YouTube Video URL डालें।"
        });
      }

      video.youtubeUrl = youtubeUrl.trim();
      video.youtubeVideoId = youtubeVideoId;
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Description must be text."
        });
      }

      video.description = description;
    }

    if (language !== undefined) {
      if (!["Hindi", "English"].includes(language)) {
        return res.status(400).json({
          success: false,
          message: "Invalid language."
        });
      }

      video.language = language;
    }

    if (displayOrder !== undefined) {
      if (
        !Number.isInteger(displayOrder) ||
        displayOrder < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Display order must be a positive integer."
        });
      }

      video.displayOrder = displayOrder;
    }

    await video.save();

    return res.status(200).json({
      success: true,
      message: "Video सफलतापूर्वक Update हुआ।",
      video
    });

  } catch (error) {
    console.error("Update Video Error:", error.message);

    return res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === "ValidationError"
          ? error.message
          : "Video Update करने में समस्या हुई।"
    });
  }
};

// =====================================
// 5. PUBLISH / UNPUBLISH VIDEO
// =====================================

exports.togglePublishVideo = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { videoId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
      });
    }

    if (!isValidId(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Video ID."
      });
    }

    const filter = {
      _id: videoId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const video = await Video.findOne(filter);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video नहीं मिला या Access denied."
      });
    }

    video.isPublished = !video.isPublished;

    await video.save();

    return res.status(200).json({
      success: true,
      message: video.isPublished
        ? "Video Published हो गया।"
        : "Video Unpublished हो गया।",
      video
    });

  } catch (error) {
    console.error("Publish Video Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Publish Status बदलने में समस्या हुई।"
    });
  }
};

// =====================================
// 6. DELETE VIDEO
// =====================================

exports.deleteVideo = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);
    const { videoId } = req.params;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID missing."
      });
    }

    if (!isValidId(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Video ID."
      });
    }

    const filter = {
      _id: videoId,
      schoolId
    };

    if (req.user.role !== "admin") {
      filter.createdBy = req.user.userId;
    }

    const video = await Video.findOneAndDelete(filter);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video नहीं मिला या Access denied."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Video सफलतापूर्वक Delete हुआ।"
    });

  } catch (error) {
    console.error("Delete Video Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Video Delete करने में समस्या हुई।"
    });
  }
};
