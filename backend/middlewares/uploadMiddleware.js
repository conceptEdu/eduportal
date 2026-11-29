
const multer = require("multer");
const path = require("path");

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

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const allowedMimeTypesForExtension =
      allowedMimeTypes[extension];

    if (
      !allowedMimeTypesForExtension ||
      !allowedMimeTypesForExtension.includes(file.mimetype)
    ) {
      return cb(
        new Error("Only valid .xlsx and .csv files are allowed")
      );
    }

    cb(null, true);
  }
});

module.exports = upload;
