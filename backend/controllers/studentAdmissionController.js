
const StudentAdmission = require("../models/StudentAdmission");
const Class = require("../models/Class");
const Section = require("../models/Section");
const Stream = require("../models/Stream");

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const xlsx = require("xlsx");
const { google } = require("googleapis");

// Get and validate current school
const getSchoolId = (req) => {
  if (!req.schoolId) {
    throw new Error("School identification is required");
  }

  return req.schoolId;
};

// Normalize import headers
const normalizeHeader = (header) => {
  return String(header || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

// Normalize Excel, CSV and Google Sheet rows
const normalizeImportRow = (row) => {
  const normalized = {};

  Object.entries(row || {}).forEach(([key, value]) => {
    normalized[normalizeHeader(key)] = value;
  });

  return {
    AdmissionNumber: String(
      normalized.admissionnumber ?? ""
    ).trim(),

    StudentName: String(
      normalized.studentname ?? ""
    ).trim(),

    Class: String(
      normalized.class ?? ""
    ).trim(),

    Section: String(
      normalized.section ?? ""
    ).trim(),

    Stream: String(
      normalized.stream ?? ""
    ).trim()
  };
};

// Escape regular expression
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Create single student admission
const createStudentAdmission = async (req, res) => {
  try {
    const schoolId = getSchoolId(req);

    const {
      admissionNumber,
      studentName,
      classId,
      sectionId,
      streamId
    } = req.body;

    if (!admissionNumber || !studentName || !classId) {
      return res.status(400).json({
        success: false,
        message: "Admission Number, Student Name and Class are required"
      });
    }

    const normalizedAdmissionNumber = String(admissionNumber)
      .trim()
      .toUpperCase();

    const normalizedStudentName = String(studentName).trim();

    if (!normalizedAdmissionNumber) {
      return res.status(400).json({
        success: false,
        message: "Admission Number is required"
      });
    }

    if (
      normalizedStudentName.length < 2 ||
      normalizedStudentName.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Student name must contain 2 to 100 characters"
      });
    }

    // Check class within the same school
    const selectedClass = await Class.findOne({
      _id: classId,
      schoolId,
      isActive: true
    });

    if (!selectedClass) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive class"
      });
    }

    // Section is mandatory
    if (!sectionId) {
      return res.status(400).json({
        success: false,
        message: "Section is required"
      });
    }

    // Section must belong to selected school and class
    const selectedSection = await Section.findOne({
      _id: sectionId,
      schoolId,
      classId: selectedClass._id,
      isActive: true
    });

    if (!selectedSection) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive section for selected class"
      });
    }

    // Validate stream within the same school and class
    let selectedStream = null;

    if (selectedClass.hasStreams) {
      if (!streamId) {
        return res.status(400).json({
          success: false,
          message: "Stream is required for this class"
        });
      }

      selectedStream = await Stream.findOne({
        _id: streamId,
        schoolId,
        classId: selectedClass._id,
        isActive: true
      });

      if (!selectedStream) {
        return res.status(400).json({
          success: false,
          message: "Invalid stream for selected class"
        });
      }
    } else if (streamId) {
      return res.status(400).json({
        success: false,
        message: "Stream is not applicable for this class"
      });
    }

    // Check duplicate within the same school
    const existingAdmission = await StudentAdmission.findOne({
      schoolId,
      admissionNumber: normalizedAdmissionNumber
    });

    if (existingAdmission) {
      return res.status(409).json({
        success: false,
        message: "Admission Number already exists in this school"
      });
    }

    // Generate secure PIN
    const registrationPIN = crypto
      .randomInt(100000, 1000000)
      .toString();

    const registrationPinHash = await bcrypt.hash(
      registrationPIN,
      12
    );

    const pinExpiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000
    );

    // Create school-specific admission
    const admission = await StudentAdmission.create({
      schoolId,
      admissionNumber: normalizedAdmissionNumber,
      studentName: normalizedStudentName,
      classId: selectedClass._id,
      sectionId: selectedSection._id,
      streamId: selectedStream?._id || null,
      registrationPinHash,
      pinExpiresAt,
      createdBy: req.user.userId
    });

    return res.status(201).json({
      success: true,
      message: "Student admission created successfully",
      data: {
        id: admission._id,
        admissionNumber: admission.admissionNumber,
        studentName: admission.studentName,
        class: selectedClass.name,
        section: selectedSection.name,
        stream: selectedStream?.name || null,
        registrationPIN,
        pinExpiresAt: admission.pinExpiresAt
      }
    });

  } catch (error) {
    console.error("Create Student Admission Error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Admission Number already exists in this school"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create student admission"
    });
  }
};

// Extract Spreadsheet ID from Google Sheets URL
const getSpreadsheetId = (url) => {
  if (typeof url !== "string") {
    throw new Error("Google Sheets URL is required");
  }

  const match = url.match(
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)(?:\/|$)/
  );

  if (!match) {
    throw new Error("Invalid Google Sheets URL");
  }

  return match[1];
};

// Read Excel / CSV buffer
const readUploadedFile = (buffer) => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error("Invalid uploaded file");
  }

  const workbook = xlsx.read(buffer, {
    type: "buffer",
    cellDates: false
  });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("File does not contain a worksheet");
  }

  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

  if (!firstSheet) {
    throw new Error("File does not contain a worksheet");
  }

  return xlsx.utils.sheet_to_json(firstSheet, {
    defval: "",
    raw: false
  });
};

// Read Google Sheets rows
const readGoogleSheet = async (
  url,
  accessType,
  range = "Sheet1!A:E"
) => {
  const spreadsheetId = getSpreadsheetId(url);

  let auth;

  if (accessType === "public") {
    if (!process.env.GOOGLE_SHEETS_API_KEY) {
      throw new Error("Google Sheets API key is not configured");
    }

    auth = process.env.GOOGLE_SHEETS_API_KEY;

  } else if (accessType === "private") {
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_FILE) {
      throw new Error("Service Account file is not configured");
    }

    const serviceAuth = new google.auth.GoogleAuth({
      keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_FILE,
      scopes: [
        "https://www.googleapis.com/auth/spreadsheets.readonly"
      ]
    });

    auth = await serviceAuth.getClient();

  } else {
    throw new Error("Invalid Google Sheets access type");
  }

  const sheets = google.sheets({
    version: "v4",
    auth
  });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range
  });

  const values = response.data.values || [];

  if (values.length < 2) {
    return [];
  }

  const headers = values[0].map((header) =>
    String(header).trim()
  );

  return values.slice(1).map((row) => {
    const item = {};

    headers.forEach((header, index) => {
      item[header] = row[index] || "";
    });

    return item;
  });
};

// Common Bulk Import Function
const importStudentRows = async (rows, req, res) => {
  const schoolId = getSchoolId(req);

  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No student records found"
    });
  }

  if (rows.length > 1500) {
    return res.status(400).json({
      success: false,
      message: "Maximum 1500 records allowed per import"
    });
  }

  const results = [];
  const seenAdmissionNumbers = new Set();

  for (let index = 0; index < rows.length; index++) {
    const rowNumber = index + 2;
    const row = normalizeImportRow(rows[index]);

    try {
      const admissionNumber = row.AdmissionNumber
        .toUpperCase();

      const studentName = row.StudentName;
      const classValue = row.Class;
      const sectionValue = row.Section;
      const streamValue = row.Stream;

      if (
        !admissionNumber ||
        !studentName ||
        !classValue ||
        !sectionValue
      ) {
        throw new Error(
          "AdmissionNumber, StudentName, Class and Section are required"
        );
      }

      if (studentName.length < 2 || studentName.length > 100) {
        throw new Error("Invalid student name");
      }

      if (seenAdmissionNumbers.has(admissionNumber)) {
        throw new Error(
          "Duplicate Admission Number in uploaded data"
        );
      }

      seenAdmissionNumbers.add(admissionNumber);

      // Check duplicate within this school
      const existing = await StudentAdmission.findOne({
        schoolId,
        admissionNumber
      });

      if (existing) {
        throw new Error(
          "Admission Number already exists in this school"
        );
      }

      const classNumber = Number(
        classValue.replace(/^class\s*/i, "")
      );

      if (
        !Number.isInteger(classNumber) ||
        classNumber < 1 ||
        classNumber > 12
      ) {
        throw new Error("Invalid Class");
      }

      // Find active class within this school
      const selectedClass = await Class.findOne({
        schoolId,
        classNumber,
        isActive: true
      });

      if (!selectedClass) {
        throw new Error("Class not found or inactive");
      }

      // Section must belong to selected school and class
      const escapedSection = escapeRegex(sectionValue);

      const selectedSection = await Section.findOne({
        schoolId,
        classId: selectedClass._id,
        name: new RegExp(`^${escapedSection}$`, "i"),
        isActive: true
      });

      if (!selectedSection) {
        throw new Error(
          "Invalid or inactive Section for selected Class"
        );
      }

      // Validate stream
      let selectedStream = null;

      if (selectedClass.hasStreams) {
        if (!streamValue) {
          throw new Error("Stream is required for this class");
        }

        const escapedStream = escapeRegex(streamValue);

        selectedStream = await Stream.findOne({
          schoolId,
          name: new RegExp(`^${escapedStream}$`, "i"),
          classId: selectedClass._id,
          isActive: true
        });

        if (!selectedStream) {
          throw new Error("Invalid Stream for selected class");
        }

      } else if (streamValue) {
        throw new Error("Stream is not applicable for this class");
      }

      // Generate secure PIN
      const registrationPIN = crypto
        .randomInt(100000, 1000000)
        .toString();

      const registrationPinHash = await bcrypt.hash(
        registrationPIN,
        12
      );

      // Save actual Section ObjectId
      const admission = await StudentAdmission.create({
        schoolId,
        admissionNumber,
        studentName,
        classId: selectedClass._id,
        sectionId: selectedSection._id,
        streamId: selectedStream?._id || null,
        registrationPinHash,
        pinExpiresAt: new Date(
          Date.now() + 24 * 60 * 60 * 1000
        ),
        createdBy: req.user.userId
      });

      results.push({
        row: rowNumber,
        status: "success",
        admissionNumber: admission.admissionNumber,
        studentName: admission.studentName,
        class: selectedClass.name,
        section: selectedSection.name,
        stream: selectedStream?.name || null,
        registrationPIN
      });

    } catch (error) {
      results.push({
        row: rowNumber,
        status: "failed",
        admissionNumber: row.AdmissionNumber,
        message: error.code === 11000
          ? "Admission Number already exists in this school"
          : error.message
      });
    }
  }

  const successful = results.filter(
    (item) => item.status === "success"
  ).length;

  return res.status(200).json({
    success: true,
    message: "Bulk import processing completed",
    summary: {
      total: rows.length,
      successful,
      failed: rows.length - successful
    },
    results
  });
};

// Excel / CSV Import
const importStudentAdmissionsFile = async (req, res) => {
  try {
    getSchoolId(req);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an Excel or CSV file"
      });
    }

    const rows = readUploadedFile(req.file.buffer);

    return await importStudentRows(rows, req, res);

  } catch (error) {
    console.error("File Import Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Google Sheets Import
const importStudentAdmissionsSheet = async (req, res) => {
  try {
    getSchoolId(req);

    const { url, accessType, range } = req.body;

    if (!url || !accessType) {
      return res.status(400).json({
        success: false,
        message: "Google Sheet URL and accessType are required"
      });
    }

    const rows = await readGoogleSheet(
      url,
      accessType,
      range || "Sheet1!A:E"
    );

    return await importStudentRows(rows, req, res);

  } catch (error) {
    console.error("Google Sheet Import Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Copy-Paste Bulk Import
const importStudentAdmissionsPaste = async (req, res) => {
  try {
    getSchoolId(req);

    const { text } = req.body;

    if (!text || typeof text !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please paste student data"
      });
    }

    const lines = text
      .trim()
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "");

    if (lines.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Header and at least one student record are required"
      });
    }

    if (lines.length - 1 > 1500) {
      return res.status(400).json({
        success: false,
        message: "Maximum 1500 records allowed per import"
      });
    }

    const headers = lines[0]
      .split("\t")
      .map(normalizeHeader);

    const requiredHeaders = [
      "admissionnumber",
      "studentname",
      "class",
      "section"
    ];

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header)
    );

    if (missingHeaders.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Required columns: AdmissionNumber, StudentName, Class, Section"
      });
    }

    const rows = lines.slice(1).map((line) => {
      const values = line.split("\t");
      const item = {};

      headers.forEach((header, index) => {
        item[header] = (values[index] || "").trim();
      });

      return {
        AdmissionNumber: item.admissionnumber || "",
        StudentName: item.studentname || "",
        Class: item.class || "",
        Section: item.section || "",
        Stream: item.stream || ""
      };
    });

    return await importStudentRows(rows, req, res);

  } catch (error) {
    console.error("Paste Import Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createStudentAdmission,
  importStudentAdmissionsFile,
  importStudentAdmissionsSheet,
  importStudentAdmissionsPaste
};
