// courseController.js - Updated create method
const { deleteImage } = require('../middleware/upload');

// Create new course - UPDATED
exports.createCourse = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Clean up uploaded file if validation fails
      if (req.file && req.file.filename) {
        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    console.log('Request body:', req.body);
    console.log('Request file:', req.file ? req.file.originalname : 'No file uploaded');
    
    let imageBuffer = null;
    let imageUrl = null;
    
    // Process image if uploaded
    if (req.file) {
      imageBuffer = req.file.buffer;
      imageUrl = `/uploads/${req.file.filename}`;
      console.log('Image saved to:', imageUrl);
    }
    
    // Parse highlights
    let highlights = [];
    if (req.body.highlights) {
      try {
        highlights = JSON.parse(req.body.highlights);
      } catch (e) {
        highlights = req.body.highlights.split(',').map(h => h.trim()).filter(h => h);
      }
    }
    
    // Convert featured and trending
    const featured = req.body.featured === 'true' || req.body.featured === true || req.body.featured === 1 ? 1 : 0;
    const trending = req.body.trending === 'true' || req.body.trending === true || req.body.trending === 1 ? 1 : 0;
    
    // Prepare course data
    const courseData = {
      title: req.body.title || '',
      description: req.body.description || '',
      duration: req.body.duration || '',
      price: req.body.price || '',
      category: req.body.category || '',
      level: req.body.level || 'Beginner',
      highlights: highlights,
      featured: featured,
      trending: trending,
      image: imageBuffer,
      image_url: imageUrl
    };
    
    const course = await Course.create(courseData);
    
    if (!course) {
      // Clean up uploaded file if course creation fails
      if (req.file && req.file.filename) {
        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      throw new Error('Failed to create course');
    }
    
    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course
    });
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating course',
      error: error.message
    });
  }
};

// Update course - UPDATED with image deletion
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.getById(req.params.id);
    
    if (!course) {
      // Clean up uploaded file if course not found
      if (req.file && req.file.filename) {
        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    console.log('Updating course ID:', req.params.id);
    console.log('Request file:', req.file ? req.file.originalname : 'No new image');
    
    // Start with only the fields from req.body
    const updateData = { ...req.body };
    
    // Parse highlights if present
    if (req.body.highlights) {
      try {
        updateData.highlights = JSON.parse(req.body.highlights);
      } catch (e) {
        updateData.highlights = req.body.highlights.split(',').map(h => h.trim()).filter(h => h);
      }
    }
    
    // Handle new image upload
    let oldImageUrl = null;
    if (req.file) {
      updateData.image = req.file.buffer;
      updateData.image_url = `/uploads/${req.file.filename}`;
      oldImageUrl = course.image_url;
      console.log('New image saved:', updateData.image_url);
    }
    
    // Handle featured and trending
    if (updateData.featured !== undefined) {
      updateData.featured = updateData.featured === true || updateData.featured === 'true' || updateData.featured === 1 ? 1 : 0;
    }
    
    if (updateData.trending !== undefined) {
      updateData.trending = updateData.trending === true || updateData.trending === 'true' || updateData.trending === 1 ? 1 : 0;
    }
    
    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null || updateData[key] === '') {
        delete updateData[key];
      }
    });
    
    // Remove image fields if no new image
    if (!req.file) {
      delete updateData.image;
      delete updateData.image_url;
    }
    
    const updatedCourse = await Course.update(req.params.id, updateData);
    
    // Delete old image after successful update
    if (oldImageUrl && updatedCourse) {
      deleteImage(oldImageUrl);
    }
    
    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      data: updatedCourse
    });
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating course',
      error: error.message
    });
  }
};