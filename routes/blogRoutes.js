const express = require('express');
const router = express.Router();

const {
  getAllBlogs,
  getBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
  likeBlog,
  unlikeBlog,
  addComment,
  getComments,
  getBlogStats,
  getPopularBlogs
} = require('../controllers/blogController');

const { body } = require('express-validator');
const multer = require('multer');

// Use memory storage for multiple file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ✅ Validation
const blogValidation = [
  body('title').notEmpty().withMessage('Title is required'),
  body('content').notEmpty().withMessage('Content is required')
];

const commentValidation = [
  body('author_name').notEmpty().withMessage('Name is required'),
  body('content').notEmpty().withMessage('Comment is required')
];

// ✅ Routes

// GET all blogs
router.get('/', getAllBlogs);

// GET blog stats
router.get('/stats', getBlogStats);

// GET popular blogs
router.get('/popular', getPopularBlogs);

// GET single blog
router.get('/:id', getBlogById);

// CREATE blog (multiple images)
router.post(
  '/',
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'author_avatar', maxCount: 1 }
  ]),
  blogValidation,
  createBlog
);

// UPDATE blog
router.put(
  '/:id',
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'author_avatar', maxCount: 1 }
  ]),
  updateBlog
);

// DELETE blog
router.delete('/:id', deleteBlog);

// LIKE blog
router.post('/:id/like', likeBlog);

// UNLIKE blog
router.post('/:id/unlike', unlikeBlog);

// ADD comment
router.post('/:id/comments', commentValidation, addComment);

// GET comments
router.get('/:id/comments', getComments);

module.exports = router;