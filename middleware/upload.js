const multer = require('multer');
const path = require('path');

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

// Create multer upload instance with memory storage
const upload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// Middleware for single file upload (for courses)
const uploadSingle = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    
    // Generate virtual filename for URL (without saving to disk)
    if (req.file) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(req.file.originalname);
      req.file.generatedFilename = uniqueSuffix + ext;
      console.log('Image received:', req.file.originalname, 'Size:', req.file.size, 'bytes');
    }
    
    next();
  });
};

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
    
    // Generate virtual filenames for URLs (without saving to disk)
    if (req.files) {
      if (req.files.image && req.files.image[0]) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(req.files.image[0].originalname);
        req.files.image[0].generatedFilename = uniqueSuffix + ext;
        console.log('Blog image received:', req.files.image[0].originalname, 'Size:', req.files.image[0].size, 'bytes');
      }
      
      if (req.files.author_avatar && req.files.author_avatar[0]) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(req.files.author_avatar[0].originalname);
        req.files.author_avatar[0].generatedFilename = uniqueSuffix + ext;
        console.log('Author avatar received:', req.files.author_avatar[0].originalname, 'Size:', req.files.author_avatar[0].size, 'bytes');
      }
    }
    
    next();
  });
};

// Helper function to generate virtual image URL
const generateImageUrl = (type, filename) => {
  return `/api/images/${type}/${filename}`;
};

module.exports = { uploadSingle, uploadBlogFiles };