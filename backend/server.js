
require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Database Connection
const connectDB = require("./config/db");

// Tenant Middleware
const tenantMiddleware = require("./middlewares/tenantMiddleware");

// Import Routes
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

// Initialize Express
const app = express();

// Allowed Frontend Domains
const allowedOrigins = [
  "https://portalssp.in",
  "https://knhs.portalssp.in",
  "https://phskandsar.portalssp.in"
];

// CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without Origin (Postman/server requests).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-School-Domain"
  ]
}));

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Home API - Public
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal MERN Backend Running!",
    version: "1.0.0"
  });
});

// Health API - Public
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal API is healthy",
    database: "Connection status managed by server"
  });
});

// Main Portal Origin Protection
const mainPortalOnly = (req, res, next) => {
  const origin = req.get("origin");

  // Allow Postman and server-to-server requests.
  if (!origin) {
    return next();
  }

  try {
    const url = new URL(origin);

    if (
      url.hostname.toLowerCase() !== "portalssp.in" ||
      (process.env.NODE_ENV === "production" &&
        url.protocol !== "https:")
    ) {
      return res.status(403).json({
        success: false,
        message: "Main Super Admin Portal access denied."
      });
    }

    next();
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid request origin."
    });
  }
};

// Super Admin APIs
// IMPORTANT: These routes must stay BEFORE Tenant Middleware.
app.use(
  "/api/super-admin",
  mainPortalOnly,
  superAdminRoutes
);

// Tenant Identification
// All school APIs below require a valid school domain.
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
      statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message || "Internal Server Error"
  });
});

// Server Configuration
const PORT = process.env.PORT || 5000;

// Start Server
const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`EduPortal Server running on port ${PORT}`);
      console.log("MongoDB connection initialized");
      console.log("Multi-School Tenant Middleware enabled");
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
