const express = require('express');
const router = express.Router();

const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseStats
} = require('../controllers/courseController');

const { body } = require('express-validator');
const { uploadSingle } = require('../middleware/upload');

// ✅ Validation Rules
const courseValidation = [
  body('title').notEmpty().withMessage('Title is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('price').optional().isNumeric().withMessage('Price must be a number'),
  body('rating').optional().isNumeric().withMessage('Rating must be a number')
];

// ✅ Routes

// GET all courses
router.get('/', getAllCourses);

// GET course stats
router.get('/stats', getCourseStats);

// GET single course
router.get('/:id', getCourseById);

// CREATE course
router.post(
  '/',
  uploadSingle,
  courseValidation,
  createCourse
);

// UPDATE course
router.put(
  '/:id',
  uploadSingle,
  courseValidation,
  updateCourse
);

// DELETE course
router.delete('/:id', deleteCourse);

module.exports = router;