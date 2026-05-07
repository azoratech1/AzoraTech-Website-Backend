const Blog = require('../models/Blog');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');
const { deleteImage } = require('../middleware/upload');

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

// Create new blog - FIXED VERSION
exports.createBlog = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Clean up uploaded files if validation fails
      if (req.files) {
        if (req.files.image && req.files.image[0] && req.files.image[0].filename) {
          const filePath = path.join(__dirname, '../uploads', req.files.image[0].filename);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        if (req.files.author_avatar && req.files.author_avatar[0] && req.files.author_avatar[0].filename) {
          const filePath = path.join(__dirname, '../uploads', req.files.author_avatar[0].filename);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      }
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    console.log('Request body:', req.body);
    console.log('Request files:', req.files ? Object.keys(req.files) : 'No files');
    
    let imageBuffer = null;
    let imageUrl = null;
    let authorAvatarBuffer = null;
    let authorAvatarUrl = null;
    
    // Ensure upload directory exists
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Process image if uploaded
    if (req.files && req.files.image && req.files.image[0]) {
      const imageFile = req.files.image[0];
      imageBuffer = imageFile.buffer;
      imageUrl = `/uploads/${imageFile.filename}`;
      
      // Save file to disk
      const filePath = path.join(uploadDir, imageFile.filename);
      fs.writeFileSync(filePath, imageFile.buffer);
      console.log('Image saved to:', filePath);
    }
    
    // Process author avatar if uploaded
    if (req.files && req.files.author_avatar && req.files.author_avatar[0]) {
      const avatarFile = req.files.author_avatar[0];
      authorAvatarBuffer = avatarFile.buffer;
      authorAvatarUrl = `/uploads/${avatarFile.filename}`;
      
      // Save file to disk
      const filePath = path.join(uploadDir, avatarFile.filename);
      fs.writeFileSync(filePath, avatarFile.buffer);
      console.log('Avatar saved to:', filePath);
    }
    
    // Parse tags if provided
    let tags = [];
    if (req.body.tags) {
      try {
        tags = JSON.parse(req.body.tags);
      } catch (e) {
        tags = req.body.tags.split(',').map(t => t.trim()).filter(t => t);
      }
    }
    
    // Convert featured and trending to integers
    const featured = req.body.featured === 'true' || req.body.featured === true || req.body.featured === 1 ? 1 : 0;
    const trending = req.body.trending === 'true' || req.body.trending === true || req.body.trending === 1 ? 1 : 0;
    
    const blogData = {
      title: req.body.title || '',
      excerpt: req.body.excerpt || '',
      content: req.body.content || '',
      category: req.body.category || '',
      read_time: req.body.read_time || '',
      date: req.body.date || new Date().toISOString().split('T')[0],
      author_name: req.body.author_name || '',
      author_role: req.body.author_role || '',
      author_avatar: authorAvatarBuffer,
      author_avatar_url: authorAvatarUrl,
      tags: tags,
      likes: 0,
      comments_count: 0,
      views: 0,
      featured: featured,
      trending: trending,
      image: imageBuffer,
      image_url: imageUrl
    };
    
    console.log('Blog data being saved:', {
      title: blogData.title,
      category: blogData.category,
      author_name: blogData.author_name,
      hasImage: !!blogData.image_url,
      hasAvatar: !!blogData.author_avatar_url
    });
    
    const blog = await Blog.create(blogData);
    
    if (!blog) {
      // Clean up uploaded files if blog creation fails
      if (imageUrl) {
        const filePath = path.join(__dirname, '..', imageUrl);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      if (authorAvatarUrl) {
        const filePath = path.join(__dirname, '..', authorAvatarUrl);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      throw new Error('Failed to create blog');
    }
    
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
      // Clean up uploaded files if blog not found
      if (req.files) {
        if (req.files.image && req.files.image[0] && req.files.image[0].filename) {
          const filePath = path.join(__dirname, '../uploads', req.files.image[0].filename);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        if (req.files.author_avatar && req.files.author_avatar[0] && req.files.author_avatar[0].filename) {
          const filePath = path.join(__dirname, '../uploads', req.files.author_avatar[0].filename);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      }
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }
    
    console.log('Updating blog ID:', req.params.id);
    console.log('Request body:', req.body);
    console.log('Request files:', req.files ? Object.keys(req.files) : 'No new files');
    
    // Start with only the fields from req.body
    const updateData = { ...req.body };
    
    // Parse tags if present
    if (req.body.tags) {
      try {
        updateData.tags = JSON.parse(req.body.tags);
      } catch (e) {
        updateData.tags = req.body.tags.split(',').map(t => t.trim()).filter(t => t);
      }
    }
    
    // Ensure upload directory exists
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    let oldImageUrl = null;
    let oldAvatarUrl = null;
    
    // Handle image upload - ONLY if new file is provided
    if (req.files && req.files.image && req.files.image[0]) {
      const imageFile = req.files.image[0];
      updateData.image = imageFile.buffer;
      updateData.image_url = `/uploads/${imageFile.filename}`;
      oldImageUrl = blog.image_url;
      
      // Save new file to disk
      const filePath = path.join(uploadDir, imageFile.filename);
      fs.writeFileSync(filePath, imageFile.buffer);
      console.log('New image saved to:', filePath);
    }
    
    // Handle author avatar - ONLY if new file is provided
    if (req.files && req.files.author_avatar && req.files.author_avatar[0]) {
      const avatarFile = req.files.author_avatar[0];
      updateData.author_avatar = avatarFile.buffer;
      updateData.author_avatar_url = `/uploads/${avatarFile.filename}`;
      oldAvatarUrl = blog.author_avatar_url;
      
      // Save new file to disk
      const filePath = path.join(uploadDir, avatarFile.filename);
      fs.writeFileSync(filePath, avatarFile.buffer);
      console.log('New avatar saved to:', filePath);
    }
    
    // Convert featured and trending to integers
    if (updateData.featured !== undefined) {
      updateData.featured = updateData.featured === 'true' || updateData.featured === true || updateData.featured === 1 ? 1 : 0;
    }
    
    if (updateData.trending !== undefined) {
      updateData.trending = updateData.trending === 'true' || updateData.trending === true || updateData.trending === 1 ? 1 : 0;
    }
    
    // Remove undefined values from updateData
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null || updateData[key] === '') {
        delete updateData[key];
      }
    });
    
    // Remove image fields if no new image was uploaded
    if (!req.files || !req.files.image) {
      delete updateData.image;
      delete updateData.image_url;
    }
    
    // Remove avatar fields if no new avatar was uploaded
    if (!req.files || !req.files.author_avatar) {
      delete updateData.author_avatar;
      delete updateData.author_avatar_url;
    }
    
    console.log('Final update data keys:', Object.keys(updateData));
    
    const updatedBlog = await Blog.update(req.params.id, updateData);
    
    // Delete old images after successful update
    if (oldImageUrl && updatedBlog) {
      const oldFilePath = path.join(__dirname, '..', oldImageUrl);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
        console.log('Old image deleted:', oldFilePath);
      }
    }
    
    if (oldAvatarUrl && updatedBlog) {
      const oldFilePath = path.join(__dirname, '..', oldAvatarUrl);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
        console.log('Old avatar deleted:', oldFilePath);
      }
    }
    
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
        console.log('Image deleted:', filePath);
      }
    }
    
    if (blog.author_avatar_url) {
      const avatarPath = path.join(__dirname, '..', blog.author_avatar_url);
      if (fs.existsSync(avatarPath)) {
        fs.unlinkSync(avatarPath);
        console.log('Avatar deleted:', avatarPath);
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