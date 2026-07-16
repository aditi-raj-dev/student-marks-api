const ExcelJS = require('exceljs');
const pool = require('../config/db');

// ================= UPLOAD STUDENTS =================

exports.uploadStudents = async (req, res) => {
  try {

    // Check if file exists
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    // Read Excel file
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const worksheet = workbook.worksheets[0];

    const errors = [];
    const validStudents = [];

    // Loop through rows
    worksheet.eachRow((row, rowNumber) => {

      // Skip header row
      if (rowNumber === 1) return;

      // Read columns
      const name = row.getCell(1).value?.toString().trim();
      const subject = row.getCell(2).value?.toString().trim();
      const marks = parseFloat(row.getCell(3).value);
      const emailid = row.getCell(4).value?.toString().trim();

      // Name validation
      if (!name) {
        errors.push(`Row ${rowNumber}: Name is required`);
        return;
      }

      // Subject validation
      if (!subject) {
        errors.push(`Row ${rowNumber}: Subject is required`);
        return;
      }

      // Marks validation
      if (isNaN(marks) || marks < 0 || marks > 100) {
        errors.push(`Row ${rowNumber}: Marks must be between 0 and 100`);
        return;
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailid || !emailRegex.test(emailid)) {
        errors.push(`Row ${rowNumber}: Invalid email`);
        return;
      }

      // Store valid student
      validStudents.push({
        name,
        subject,
        marks,
        emailid
      });
    });

    // Insert into PostgreSQL
    let savedCount = 0;

    for (const student of validStudents) {

      await pool.query(
        `
        INSERT INTO students (name, subject, marks, emailid) VALUES ($1, $2, $3, $4) 
        `,
        [
          student.name,
          student.subject,
          student.marks,
          student.emailid
        ]
      );

      savedCount++;
    }

    // Success response
    res.status(201).json({
      success: true,
      message: `${savedCount} students uploaded successfully`,
      skippedRows: errors
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

// ================= GET ALL STUDENTS =================

exports.getAllStudents = async (req, res) => {

  try {

    const {
      subject,
      name,
      minMarks,
      maxMarks,
      sortBy = 'id',
      order = 'ASC',
      page = 1,
      limit = 10
    } = req.query;

    // Dynamic WHERE conditions
    const conditions = [];
    const values = [];
    let idx = 1;

    // Subject filter
    if (subject) {
      conditions.push(`subject ILIKE $${idx++}`);
      values.push(`%${subject}%`);
    }

    // Name filter
    if (name) {
      conditions.push(`name ILIKE $${idx++}`);
      values.push(`%${name}%`);
    }

    // Minimum marks filter
    if (minMarks) {
      conditions.push(`marks >= $${idx++}`);
      values.push(parseFloat(minMarks));
    }

    // Maximum marks filter
    if (maxMarks) {
      conditions.push(`marks <= $${idx++}`);
      values.push(parseFloat(maxMarks));
    }

    // Safe sorting
    const allowedSort = ['id', 'name', 'marks', 'subject'];

    const safeSortBy = allowedSort.includes(sortBy)
      ? sortBy
      : 'id';

    const safeOrder =
      order.toUpperCase() === 'DESC'
        ? 'DESC'
        : 'ASC';

    // Pagination
    const offset =
      (parseInt(page) - 1) * parseInt(limit);

    // WHERE clause
    const whereClause = conditions.length
      ? 'WHERE ' + conditions.join(' AND ')
      : '';

    // Main query
    const query = `
      SELECT * FROM students
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeOrder}
      LIMIT $${idx++} OFFSET $${idx++}
    `;

    values.push(parseInt(limit), offset);

    // Execute query
    const result = await pool.query(query, values);

    // Count total rows
    const countResult = await pool.query(
      `
      SELECT COUNT(*) FROM students
      ${whereClause}
      `,
      values.slice(0, -2)
    );

    // Response
    res.status(200).json({
      success: true,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit),
      data: result.rows
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};