
const multer = require("multer");
const path = require("path");
const XLSX = require("xlsx");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = {
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ],
  ".csv": [
    "text/csv",
    "application/csv",
    "text/plain",
    "application/vnd.ms-excel"
  ]
};

const createUploadError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 20,
    parts: 21
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const allowedTypes = allowedMimeTypes[extension];

    if (!allowedTypes || !allowedTypes.includes(file.mimetype)) {
      return cb(
        createUploadError(
          "केवल मान्य .xlsx और .csv फाइल अपलोड करें।"
        )
      );
    }

    cb(null, true);
  }
});

// Validate actual file content after Multer stores it in memory.
const validateFileContent = (file) => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw createUploadError("अपलोड की गई फाइल खाली या अमान्य है।");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  try {
    if (extension === ".xlsx") {
      // XLSX files are ZIP-based and start with PK signature.
      const isZipFile =
        file.buffer.length >= 4 &&
        file.buffer[0] === 0x50 &&
        file.buffer[1] === 0x4b &&
        file.buffer[2] === 0x03 &&
        file.buffer[3] === 0x04;

      if (!isZipFile) {
        throw createUploadError("फाइल वास्तविक XLSX Excel फाइल नहीं है।");
      }

      const workbook = XLSX.read(file.buffer, {
        type: "buffer",
        bookSheets: true,
        cellFormula: false,
        cellHTML: false
      });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        throw createUploadError("Excel फाइल में कोई मान्य worksheet नहीं है।");
      }

      return true;
    }

    if (extension === ".csv") {
      // CSV must be valid UTF-8 text, not binary content.
      const csvText = new TextDecoder("utf-8", {
        fatal: true
      }).decode(file.buffer);

      const cleanText = csvText.replace(/^\uFEFF/, "").trim();

      if (!cleanText || cleanText.includes("\u0000")) {
        throw createUploadError("CSV फाइल खाली या अमान्य है।");
      }

      const workbook = XLSX.read(cleanText, {
        type: "string",
        bookSheets: true,
        cellFormula: false,
        cellHTML: false
      });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        throw createUploadError("CSV फाइल का format मान्य नहीं है।");
      }

      return true;
    }

    throw createUploadError("अनुमति प्राप्त file format नहीं है।");
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    throw createUploadError(
      "फाइल corrupt है या उसका वास्तविक format मान्य नहीं है।"
    );
  }
};

// Convert Multer errors into clear client errors.
const handleUploadError = (error, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(
        createUploadError("फाइल का आकार 5 MB से अधिक नहीं होना चाहिए।")
      );
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      return next(
        createUploadError("एक बार में केवल एक फाइल अपलोड कर सकते हैं।")
      );
    }

    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return next(
        createUploadError("अनपेक्षित file field मिला है।")
      );
    }

    return next(
      createUploadError("फाइल अपलोड करने में समस्या हुई।")
    );
  }

  next(error);
};

// Preserve Multer's existing route API, e.g. upload.single("file").
const wrapUploadMiddleware = (multerMiddleware) => {
  return (req, res, next) => {
    multerMiddleware(req, res, (error) => {
      if (error) {
        return handleUploadError(error, next);
      }

      try {
        if (req.file) {
          validateFileContent(req.file);
        }

        if (Array.isArray(req.files)) {
          req.files.forEach(validateFileContent);
        } else if (req.files && typeof req.files === "object") {
          Object.values(req.files)
            .flat()
            .forEach(validateFileContent);
        }

        next();
      } catch (validationError) {
        next(validationError);
      }
    });
  };
};

const wrappedUpload = {
  single: (fieldName) =>
    wrapUploadMiddleware(upload.single(fieldName)),

  array: (fieldName, maxCount) =>
    wrapUploadMiddleware(upload.array(fieldName, maxCount)),

  fields: (fields) =>
    wrapUploadMiddleware(upload.fields(fields)),

  any: () =>
    wrapUploadMiddleware(upload.any()),

  none: () =>
    wrapUploadMiddleware(upload.none())
};

module.exports = wrappedUpload;
