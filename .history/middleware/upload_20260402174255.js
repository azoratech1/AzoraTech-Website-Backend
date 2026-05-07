const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure memory storage (no disk storage)
const memoryStorage = multer.memoryStorage();

// File filter for images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'), false);
  }
};

// Create multer upload instance for multiple files with memory storage
const upload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// Middleware for multiple files upload (for blogs)
const uploadBlogFiles = (req, res, next) => {
  const uploadFields = upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'author_avatar', maxCount: 1 }
  ]);
  
  uploadFields(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    
    // Generate filenames for URLs (without saving to disk)
    if (req.files) {
      if (req.files.image && req.files.image[0]) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(req.files.image[0].originalname);
        req.files.image[0].generatedFilename = uniqueSuffix + ext;
      }
      
      if (req.files.author_avatar && req.files.author_avatar[0]) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(req.files.author_avatar[0].originalname);
        req.files.author_avatar[0].generatedFilename = uniqueSuffix + ext;
      }
    }
    
    next();
  });
};

// Middleware for single file upload (for courses)
const uploadSingle = upload.single('image');

// Helper function to delete image (not needed for DB storage, kept for compatibility)
const deleteImage = (imageUrl) => {
  // No disk deletion needed for DB storage
  console.log('Image URL marked for deletion:', imageUrl);
  return true;
};

module.exports = { uploadSingle, uploadBlogFiles, deleteImage };