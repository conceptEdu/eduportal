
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

// Initialize Express
const app = express();

// Allowed School Domains
const allowedOrigins = [
  "https://knhs.portalssp.in",
  "https://phskandsar.portalssp.in"
];

// CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without Origin (e.g. Postman).
    // Tenant Middleware still validates school identity.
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

// Tenant Identification
// All API routes below this point require a valid school.
app.use("/api", tenantMiddleware);

// API Routes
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
      console.log(
        `EduPortal Server running on port ${PORT}`
      );
      console.log("MongoDB connection initialized");
      console.log("Multi-School Tenant Middleware enabled");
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
