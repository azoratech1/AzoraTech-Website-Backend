const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure disk storage for saving files
const diskStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename with original extension
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

// Memory storage for buffer (if you want to store in DB)
const memoryStorage = multer.memoryStorage();

// File filter for images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'), false);
  }
};

// Create multer upload instances
const uploadDisk = multer({
  storage: diskStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

const uploadMemory = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// Middleware for single image upload with disk storage
const uploadSingle = (req, res, next) => {
  uploadDisk.single('image')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    
    // If file was uploaded, add buffer and url to request
    if (req.file) {
      // Read file to buffer for DB storage
      const filePath = path.join(uploadDir, req.file.filename);
      try {
        req.file.buffer = fs.readFileSync(filePath);
        req.imageBuffer = req.file.buffer;
        req.imageUrl = `/uploads/${req.file.filename}`;
      } catch (readError) {
        console.error('Error reading file:', readError);
      }
    }
    
    next();
  });
};

// Middleware for single image upload with memory storage (for direct DB storage)
const uploadSingleMemory = (req, res, next) => {
  uploadMemory.single('image')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    
    if (req.file) {
      req.imageBuffer = req.file.buffer;
      // Generate filename for URL
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(req.file.originalname);
      const filename = uniqueSuffix + ext;
      req.imageUrl = `/uploads/${filename}`;
      
      // Also save to disk
      const filePath = path.join(uploadDir, filename);
      fs.writeFileSync(filePath, req.file.buffer);
      req.file.filename = filename;
    }
    
    next();
  });
};

// Middleware for multiple images upload
const uploadMultiple = (req, res, next) => {
  uploadDisk.array('images', 5)(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    
    // Process each uploaded file
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        const filePath = path.join(uploadDir, file.filename);
        try {
          file.buffer = fs.readFileSync(filePath);
        } catch (readError) {
          console.error('Error reading file:', readError);
        }
      });
    }
    
    next();
  });
};

// Helper function to delete old image
const deleteImage = (imageUrl) => {
  if (imageUrl) {
    const filePath = path.join(__dirname, '..', imageUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('Deleted old image:', filePath);
      return true;
    }
  }
  return false;
};

// Helper function to get image buffer from file
const getImageBuffer = (imageUrl) => {
  if (imageUrl) {
    const filePath = path.join(__dirname, '..', imageUrl);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath);
    }
  }
  return null;
};

module.exports = { 
  uploadSingle, 
  uploadSingleMemory,
  uploadMultiple, 
  deleteImage,
  getImageBuffer,
  uploadDir
};