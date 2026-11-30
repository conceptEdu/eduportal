
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const tenantMiddleware = require("./middlewares/tenantMiddleware");

// School Routes
const noteRoutes = require("./routes/noteRoutes");
const authRoutes = require("./routes/authRoutes");
const subjectiveQARoutes = require("./routes/subjectiveQARoutes");
const videoRoutes = require("./routes/videoRoutes");
const mcqRoutes = require("./routes/mcqRoutes");
const resultRoutes = require("./routes/resultRoutes");

const teacherAssignmentRoutes = require("./routes/teacherAssignmentRoutes");
const studentRoutes = require("./routes/studentRoutes");
const sectionRoutes = require("./routes/sectionRoutes");

const classRoutes = require("./routes/classRoutes");
const streamRoutes = require("./routes/streamRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const chapterRoutes = require("./routes/chapterRoutes");
const quizRoutes = require("./routes/quizRoutes");

// Super Admin Routes
const superAdminRoutes = require("./routes/superAdminRoutes");

const app = express();

const ROOT_DOMAIN = "portalssp.in";

// Check allowed frontend origins.
const isAllowedOrigin = (origin) => {
  try {
    const url = new URL(origin);

    if (
      process.env.NODE_ENV === "production" &&
      url.protocol !== "https:"
    ) {
      return false;
    }

    const hostname = url.hostname.toLowerCase();

    // Main Super Admin Portal
    if (hostname === ROOT_DOMAIN) {
      return true;
    }

    // Only one-level school subdomains.
    const schoolDomainPattern =
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.portalssp\.in$/;

    return schoolDomainPattern.test(hostname);

  } catch {
    return false;
  }
};

// Dynamic CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    // Allow Postman and server-to-server requests.
    if (!origin) {
      return callback(null, true);
    }

    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error("Origin not allowed by EduPortal CORS")
    );
  },
  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS"
  ],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-School-Domain"
  ]
}));

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Home API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal MERN Backend Running!",
    version: "1.0.0"
  });
});

// Health API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal API is healthy"
  });
});

// Main Portal Origin Protection
const mainPortalOnly = (req, res, next) => {
  const origin = req.get("origin");

  // Allow Postman/server requests.
  if (!origin) {
    return next();
  }

  try {
    const url = new URL(origin);

    if (
      url.hostname.toLowerCase() !== ROOT_DOMAIN ||
      (process.env.NODE_ENV === "production" &&
        url.protocol !== "https:")
    ) {
      return res.status(403).json({
        success: false,
        message: "Main Super Admin Portal access denied."
      });
    }

    return next();

  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid request origin."
    });
  }
};

// Super Admin APIs must be before Tenant Middleware.
app.use(
  "/api/super-admin",
  mainPortalOnly,
  superAdminRoutes
);

// Dynamic School Tenant Identification
app.use("/api", tenantMiddleware);

// School APIs
app.use("/api/classes", classRoutes);
app.use("/api/streams", streamRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/chapters", chapterRoutes);
app.use("/api/quiz", quizRoutes);

app.use("/api/notes", noteRoutes);
app.use("/api/subjective-qa", subjectiveQARoutes);
app.use("/api/auth", authRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/mcq", mcqRoutes);
app.use("/api/results", resultRoutes);

app.use(
  "/api/teacher-assignments",
  teacherAssignmentRoutes
);

app.use("/api/students", studentRoutes);
app.use("/api/sections", sectionRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API Route Not Found",
    path: req.originalUrl,
    method: req.method
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Application Error:", err);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 &&
      process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message || "Internal Server Error"
  });
});

// Server Configuration
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`EduPortal Server running on port ${PORT}`);
      console.log("MongoDB connection initialized");
      console.log("Dynamic CORS enabled");
      console.log("Dynamic Multi-School Tenant enabled");
      console.log("Super Admin routes enabled");
    });

    server.on("error", (error) => {
      console.error("Server Startup Error:", error.message);
      process.exit(1);
    });

  } catch (error) {
    console.error("Database Connection Error:", error.message);
    process.exit(1);
  }
};

startServer();
