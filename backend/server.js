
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

// ========================================
// RENDER REVERSE PROXY CONFIGURATION
// ========================================

// Render is behind a reverse proxy.
// Trust the immediate proxy so rate limiting
// can identify the original client IP.
app.set("trust proxy", 1);

// ========================================
// SECURITY HEADERS
// ========================================

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  next();
});

// ========================================
// CORS ORIGIN VALIDATION
// ========================================

const isAllowedOrigin = (origin) => {
  try {
    const url = new URL(origin);

    const hostname = url.hostname.toLowerCase();

    // Only standard HTTPS origins in production.
    if (
      process.env.NODE_ENV === "production" &&
      (url.protocol !== "https:" || url.port !== "")
    ) {
      return false;
    }

    // Reject non-standard ports.
    if (url.port) {
      return false;
    }

    // Main Super Admin Portal.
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

// ========================================
// CORS CONFIGURATION
// ========================================

app.use(cors({
  origin: (origin, callback) => {
    // Allow Postman and server-to-server requests.
    if (!origin) {
      return callback(null, true);
    }

    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    const error = new Error(
      "Origin not allowed by EduPortal CORS"
    );

    error.statusCode = 403;

    return callback(error);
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
  ],

  optionsSuccessStatus: 204
}));

// ========================================
// REQUEST BODY LIMITS
// ========================================

app.use(express.json({
  limit: "2mb"
}));

app.use(express.urlencoded({
  extended: true,
  limit: "100kb",
  parameterLimit: 1000
}));

// ========================================
// HOME API
// ========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal MERN Backend Running!",
    version: "1.0.0"
  });
});

// ========================================
// HEALTH API
// ========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EduPortal API is healthy"
  });
});

// ========================================
// MAIN PORTAL ORIGIN PROTECTION
// ========================================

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
      url.port !== "" ||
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

// ========================================
// SUPER ADMIN APIs
// MUST BE BEFORE TENANT MIDDLEWARE
// ========================================

app.use(
  "/api/super-admin",
  mainPortalOnly,
  superAdminRoutes
);

// ========================================
// DYNAMIC SCHOOL TENANT IDENTIFICATION
// ========================================

app.use("/api", tenantMiddleware);

// ========================================
// SCHOOL APIs
// ========================================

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

// ========================================
// 404 HANDLER
// ========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API Route Not Found",
    path: req.originalUrl,
    method: req.method
  });
});

// ========================================
// GLOBAL ERROR HANDLER
// ========================================

app.use((err, req, res, next) => {
  console.error("Application Error:", err);

  if (res.headersSent) {
    return next(err);
  }

  let statusCode =
    err.statusCode ||
    err.status ||
    500;

  // Invalid JSON request.
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
  }

  // Request body too large.
  if (err.type === "entity.too.large") {
    statusCode = 413;
  }

  // Accept only valid HTTP error status codes.
  if (
    !Number.isInteger(statusCode) ||
    statusCode < 400 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }

  const message =
    statusCode >= 500 &&
    process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    message
  });
});

// ========================================
// SERVER CONFIGURATION
// ========================================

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
      console.log("Render proxy configuration enabled");
      console.log("Security headers enabled");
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
