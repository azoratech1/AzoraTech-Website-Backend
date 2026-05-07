const Course = require('../models/Course');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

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

// Create new course
exports.createCourse = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    let imageBuffer = null;
    let imageUrl = null;
    
    if (req.file) {
      imageBuffer = req.file.buffer;
      imageUrl = `/uploads/${req.file.filename}`;
      
      // Save file to disk
      const uploadDir = path.join(__dirname, '../uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, req.file.filename);
      fs.writeFileSync(filePath, req.file.buffer);
    }
    
    const courseData = {
      ...req.body,
      highlights: req.body.highlights ? JSON.parse(req.body.highlights) : [],
      image: imageBuffer,
      image_url: imageUrl
    };
    
    const course = await Course.create(courseData);
    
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

// Update course - FIXED VERSION
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.getById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Start with only the fields from req.body
    const updateData = { ...req.body };
    
    // Parse highlights if present
    if (req.body.highlights) {
      updateData.highlights = JSON.parse(req.body.highlights);
    }
    
    // Handle image upload - ONLY if new file is provided
    if (req.file) {
      updateData.image = req.file.buffer;
      updateData.image_url = `/uploads/${req.file.filename}`;
      
      // Save new file to disk
      const uploadDir = path.join(__dirname, '../uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, req.file.filename);
      fs.writeFileSync(filePath, req.file.buffer);
      
      // Delete old file if exists
      if (course.image_url) {
        const oldFilePath = path.join(__dirname, '..', course.image_url);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
    }
    // If no new image is provided, DO NOT send image fields
    // They will be preserved by the model
    
    // Handle featured and trending - convert boolean to integer if needed
    if (updateData.featured !== undefined) {
      updateData.featured = updateData.featured === true || updateData.featured === 'true' || updateData.featured === 1 ? 1 : 0;
    }
    
    if (updateData.trending !== undefined) {
      updateData.trending = updateData.trending === true || updateData.trending === 'true' || updateData.trending === 1 ? 1 : 0;
    }
    
    // Remove undefined values from updateData
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null) {
        delete updateData[key];
      }
    });
    
    const updatedCourse = await Course.update(req.params.id, updateData);
    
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