
// File type filter — only allow Excel files
const multer = require('multer');
const path = require('path');

// Define storage: where and how to save uploaded file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

// ─────────────────────────────────────────────────────────────
// FIXED FILE FILTER
// Now checks BOTH extension AND MIME type
// Both must pass — if either fails, file is rejected
// ─────────────────────────────────────────────────────────────
const fileFilter = (req, file, cb) => {

  // STEP 1: Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  const isValidExtension = ext === '.xlsx' || ext === '.xls';

  // STEP 2: Check MIME type
  // MIME type = file's internal type identifier
  // Set by the operating system based on actual file content
  // Much harder to fake than just renaming a file
  const allowedMimeTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    // ↑ This is the official MIME type for .xlsx files
    // (Office Open XML format — Excel 2007 and newer)

    'application/vnd.ms-excel'
    // ↑ This is the official MIME type for .xls files
    // (Old Excel format — Excel 97-2003)
  ];
  const isValidMimeType = allowedMimeTypes.includes(file.mimetype);
  // file.mimetype = MIME type sent by the client
  // .includes() checks if it's in our allowed list

  // STEP 3: BOTH must be true
  if (isValidExtension && isValidMimeType) {
    // Extension is .xlsx/.xls AND MIME type is Excel
    cb(null, true); // accept the file

  } else {
    // Build a helpful error message explaining what failed
    let reason = '';

    if (!isValidExtension && !isValidMimeType) {
      reason = 'File is not an Excel file. Only .xlsx and .xls files are allowed.';
    } else if (!isValidExtension) {
      reason = `Invalid extension "${ext}". Only .xlsx and .xls are allowed.`;
    } else if (!isValidMimeType) {
      reason = `Invalid file type detected (${file.mimetype}). File may be corrupted or disguised as Excel.`;
    }

    cb(new Error(reason), false); // reject the file
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }  // 5MB max
});

module.exports = upload;
