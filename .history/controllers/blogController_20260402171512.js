const Blog = require('../models/Blog');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

// Get all blogs
exports.getAllBlogs = async (req, res) => {
  try {
    const { category, featured, trending, search, limit } = req.query;
    const filters = { category, featured, trending, search, limit };
    
    const blogs = await Blog.getAll(filters);
    
    res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs
    });
  } catch (error) {
    console.error('Error getting blogs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching blogs',
      error: error.message
    });
  }
};

// Get single blog
exports.getBlogById = async (req, res) => {
  try {
    const blog = await Blog.getById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: blog
    });
  } catch (error) {
    console.error('Error getting blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching blog',
      error: error.message
    });
  }
};

// Create new blog
exports.createBlog = async (req, res) => {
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
    let authorAvatarBuffer = null;
    let authorAvatarUrl = null;
    
    if (req.files) {
      if (req.files.image) {
        imageBuffer = req.files.image[0].buffer;
        imageUrl = `/uploads/${req.files.image[0].filename}`;
        
        // Save file to disk
        const uploadDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const filePath = path.join(uploadDir, req.files.image[0].filename);
        fs.writeFileSync(filePath, req.files.image[0].buffer);
      }
      
      if (req.files.author_avatar) {
        authorAvatarBuffer = req.files.author_avatar[0].buffer;
        authorAvatarUrl = `/uploads/${req.files.author_avatar[0].filename}`;
        
        const uploadDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const filePath = path.join(uploadDir, req.files.author_avatar[0].filename);
        fs.writeFileSync(filePath, req.files.author_avatar[0].buffer);
      }
    }
    
    const blogData = {
      ...req.body,
      tags: req.body.tags ? JSON.parse(req.body.tags) : [],
      image: imageBuffer,
      image_url: imageUrl,
      author_avatar: authorAvatarBuffer,
      author_avatar_url: authorAvatarUrl
    };
    
    const blog = await Blog.create(blogData);
    
    res.status(201).json({
      success: true,
      message: 'Blog created successfully',
      data: blog
    });
  } catch (error) {
    console.error('Error creating blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating blog',
      error: error.message
    });
  }
};

// Update blog - FIXED VERSION
exports.updateBlog = async (req, res) => {
  try {
    const blog = await Blog.getById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    // Start with only the fields from req.body
    const updateData = { ...req.body };
    
    // Parse tags if present
    if (req.body.tags) {
      updateData.tags = JSON.parse(req.body.tags);
    }
    
    // Handle image upload - ONLY if new file is provided
    if (req.files && req.files.image) {
      const imageFile = req.files.image[0];
      updateData.image = imageFile.buffer;
      updateData.image_url = `/uploads/${imageFile.filename}`;
      
      // Save new file to disk
      const uploadDir = path.join(__dirname, '../uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, imageFile.filename);
      fs.writeFileSync(filePath, imageFile.buffer);
      
      // Delete old file if exists
      if (blog.image_url) {
        const oldFilePath = path.join(__dirname, '..', blog.image_url);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
    }
    // If no new image is provided, DO NOT send image fields
    // They will be preserved by the model
    
    // Handle author avatar - ONLY if new file is provided
    if (req.files && req.files.author_avatar) {
      const avatarFile = req.files.author_avatar[0];
      updateData.author_avatar = avatarFile.buffer;
      updateData.author_avatar_url = `/uploads/${avatarFile.filename}`;
      
      // Save new file to disk
      const uploadDir = path.join(__dirname, '../uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, avatarFile.filename);
      fs.writeFileSync(filePath, avatarFile.buffer);
      
      // Delete old file if exists
      if (blog.author_avatar_url) {
        const oldFilePath = path.join(__dirname, '..', blog.author_avatar_url);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
    }
    // If no new avatar is provided, DO NOT send avatar fields
    // They will be preserved by the model
    
    // Remove undefined values from updateData
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null) {
        delete updateData[key];
      }
    });
    
    const updatedBlog = await Blog.update(req.params.id, updateData);
    
    res.status(200).json({
      success: true,
      message: 'Blog updated successfully',
      data: updatedBlog
    });
  } catch (error) {
    console.error('Error updating blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating blog',
      error: error.message
    });
  }
};

// Delete blog
exports.deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.getById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    // Delete image files if exist
    if (blog.image_url) {
      const filePath = path.join(__dirname, '..', blog.image_url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    if (blog.author_avatar_url) {
      const avatarPath = path.join(__dirname, '..', blog.author_avatar_url);
      if (fs.existsSync(avatarPath)) {
        fs.unlinkSync(avatarPath);
      }
    }
    
    const deleted = await Blog.delete(req.params.id);
    
    if (deleted) {
      res.status(200).json({
        success: true,
        message: 'Blog deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error deleting blog'
      });
    }
  } catch (error) {
    console.error('Error deleting blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting blog',
      error: error.message
    });
  }
};

// Like blog
exports.likeBlog = async (req, res) => {
  try {
    const blog = await Blog.toggleLike(req.params.id, true);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Blog liked successfully',
      data: blog
    });
  } catch (error) {
    console.error('Error liking blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error liking blog',
      error: error.message
    });
  }
};

// Unlike blog
exports.unlikeBlog = async (req, res) => {
  try {
    const blog = await Blog.toggleLike(req.params.id, false);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Blog unliked successfully',
      data: blog
    });
  } catch (error) {
    console.error('Error unliking blog:', error);
    res.status(500).json({
      success: false,
      message: 'Error unliking blog',
      error: error.message
    });
  }
};

// Add comment to blog
exports.addComment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const blog = await Blog.getById(req.params.id);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    const comments = await Blog.addComment(req.params.id, req.body);
    
    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: comments
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding comment',
      error: error.message
    });
  }
};

// Get blog comments
exports.getComments = async (req, res) => {
  try {
    const comments = await Blog.getComments(req.params.id);
    
    res.status(200).json({
      success: true,
      count: comments.length,
      data: comments
    });
  } catch (error) {
    console.error('Error getting comments:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching comments',
      error: error.message
    });
  }
};

// Get blog statistics
exports.getBlogStats = async (req, res) => {
  try {
    const stats = await Blog.getStats();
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

// Get popular blogs
exports.getPopularBlogs = async (req, res) => {
  try {
    const limit = req.query.limit || 5;
    const blogs = await Blog.getPopular(limit);
    
    res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs
    });
  } catch (error) {
    console.error('Error getting popular blogs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching popular blogs',
      error: error.message
    });
  }
};