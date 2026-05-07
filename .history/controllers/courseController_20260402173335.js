const Course = require('../models/Course');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');
const { deleteImage } = require('../middleware/upload');

// Get all courses
exports.getAllCourses = async (req, res) => {
  try {
    const { category, featured, trending, limit } = req.query;
    const filters = { category, featured, trending, limit };
    
    const courses = await Course.getAll(filters);
    
    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    console.error('Error getting courses:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
};

// Get single course
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.getById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    console.error('Error getting course:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course',
      error: error.message
    });
  }
};

// Create new course - COMPLETELY FIXED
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
      console.log('Image saved:', imageUrl);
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
    
    // Convert featured and trending to integers (0 or 1)
    const featured = req.body.featured === 'true' || req.body.featured === true || req.body.featured === 1 ? 1 : 0;
    const trending = req.body.trending === 'true' || req.body.trending === true || req.body.trending === 1 ? 1 : 0;
    
    // Prepare course data - ensure no undefined values
    const courseData = {
      title: req.body.title || '',
      subtitle: req.body.subtitle || '',
      description: req.body.description || '',
      category: req.body.category || '',
      duration: req.body.duration || '',
      students_enrolled: parseInt(req.body.students_enrolled) || 0,
      price: req.body.price || '',
      rating: parseFloat(req.body.rating) || 0,
      featured: featured,
      trending: trending,
      tag: req.body.tag || '',
      tag_class: req.body.tag_class || '',
      color: req.body.color || '',
      highlights: highlights,
      image: imageBuffer,
      image_url: imageUrl
    };
    
    console.log('Course data being saved:', {
      title: courseData.title,
      category: courseData.category,
      duration: courseData.duration,
      price: courseData.price,
      hasImage: !!courseData.image_url
    });
    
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

// Update course - COMPLETELY FIXED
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
    console.log('Request body:', req.body);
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
    
    // Handle featured and trending - convert to integers
    if (updateData.featured !== undefined) {
      updateData.featured = updateData.featured === 'true' || updateData.featured === true || updateData.featured === 1 ? 1 : 0;
    }
    
    if (updateData.trending !== undefined) {
      updateData.trending = updateData.trending === 'true' || updateData.trending === true || updateData.trending === 1 ? 1 : 0;
    }
    
    // Convert numeric fields
    if (updateData.students_enrolled !== undefined) {
      updateData.students_enrolled = parseInt(updateData.students_enrolled) || 0;
    }
    
    if (updateData.rating !== undefined) {
      updateData.rating = parseFloat(updateData.rating) || 0;
    }
    
    // Remove undefined or empty values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null || updateData[key] === '') {
        delete updateData[key];
      }
    });
    
    // Remove image fields if no new image was uploaded
    if (!req.file) {
      delete updateData.image;
      delete updateData.image_url;
    }
    
    console.log('Final update data keys:', Object.keys(updateData));
    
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

// Delete course
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.getById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Delete image file if exists
    if (course.image_url) {
      const filePath = path.join(__dirname, '..', course.image_url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('Image deleted:', filePath);
      }
    }
    
    const deleted = await Course.delete(req.params.id);
    
    if (deleted) {
      res.status(200).json({
        success: true,
        message: 'Course deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error deleting course'
      });
    }
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting course',
      error: error.message
    });
  }
};

// Get course statistics
exports.getCourseStats = async (req, res) => {
  try {
    const stats = await Course.getStats();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
};