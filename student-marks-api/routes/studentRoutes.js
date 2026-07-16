const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const {
  uploadStudents,
  getAllStudents
} = require('../controllers/studentController');

// POST /api/students/upload
// Multer middleware runs first, then uploadStudents controller
router.post('/upload', upload.single('file'), uploadStudents);

// GET /api/students
router.get('/', getAllStudents);

module.exports = router;