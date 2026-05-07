const Service = require('../models/Service');
const { validationResult } = require('express-validator');

// Helper function to generate slug from name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

// Get all services
exports.getAllServices = async (req, res) => {
  try {
    const { category, is_popular, is_active, limit } = req.query;
    const filters = { category, is_popular, is_active, limit };
    
    const services = await Service.getAll(filters);
    
    res.status(200).json({
      success: true,
      count: services.length,
      data: services
    });
  } catch (error) {
    console.error('Error getting services:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services',
      error: error.message
    });
  }
};

// Get single service by ID
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: service
    });
  } catch (error) {
    console.error('Error getting service:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service',
      error: error.message
    });
  }
};

// Get single service by slug
exports.getServiceBySlug = async (req, res) => {
  try {
    const service = await Service.getBySlug(req.params.slug);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: service
    });
  } catch (error) {
    console.error('Error getting service by slug:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service',
      error: error.message
    });
  }
};

// Create new service
exports.createService = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    console.log('Request body:', req.body);
    console.log('Request file:', req.file ? req.file.originalname : 'No file uploaded');
    
    let imageBuffer = null;
    let imageUrl = null;
    
    // Process image if uploaded - store buffer directly in DB
    if (req.file) {
      imageBuffer = req.file.buffer;
      imageUrl = `/api/images/service/${req.file.generatedFilename}`;
      console.log('Image buffer size:', imageBuffer.length, 'bytes');
    }
    
    // Parse JSON fields
    const parseJSONField = (field) => {
      if (!req.body[field]) return [];
      try {
        return JSON.parse(req.body[field]);
      } catch (e) {
        return req.body[field].split(',').map(item => item.trim()).filter(item => item);
      }
    };
    
    // Generate slug from name if not provided
    let slug = req.body.slug;
    if (!slug && req.body.name) {
      slug = generateSlug(req.body.name);
    }
    
    // Convert boolean fields
    const is_popular = req.body.is_popular === 'true' || req.body.is_popular === true || req.body.is_popular === 1 ? 1 : 0;
    const is_active = req.body.is_active === 'true' || req.body.is_active === true || req.body.is_active === 1 ? 1 : 0;
    
    // Prepare service data
    const serviceData = {
      name: req.body.name || '',
      slug: slug,
      category: req.body.category || '',
      description: req.body.description || '',
      short_description: req.body.short_description || '',
      icon: req.body.icon || '',
      icon_class: req.body.icon_class || '',
      price: req.body.price || '',
      duration: req.body.duration || '',
      features: parseJSONField('features'),
      requirements: parseJSONField('requirements'),
      deliverables: parseJSONField('deliverables'),
      process_steps: parseJSONField('process_steps'),
      faqs: parseJSONField('faqs'),
      is_popular: is_popular,
      is_active: is_active,
      order_position: parseInt(req.body.order_position) || 0,
      meta_title: req.body.meta_title || '',
      meta_description: req.body.meta_description || '',
      image: imageBuffer,
      image_url: imageUrl
    };
    
    console.log('Service data being saved:', {
      name: serviceData.name,
      slug: serviceData.slug,
      category: serviceData.category,
      price: serviceData.price,
      hasImage: !!serviceData.image,
      imageSize: serviceData.image ? serviceData.image.length : 0
    });
    
    const service = await Service.create(serviceData);
    
    if (!service) {
      throw new Error('Failed to create service');
    }
    
    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: service
    });
  } catch (error) {
    console.error('Error creating service:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating service',
      error: error.message
    });
  }
};

// Update service
exports.updateService = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    console.log('Updating service ID:', req.params.id);
    console.log('Request body:', req.body);
    console.log('Request file:', req.file ? req.file.originalname : 'No new image');
    
    // Start with only the fields from req.body
    const updateData = { ...req.body };
    
    // Parse JSON fields if present
    const jsonFields = ['features', 'requirements', 'deliverables', 'process_steps', 'faqs'];
    for (const field of jsonFields) {
      if (req.body[field]) {
        try {
          updateData[field] = JSON.parse(req.body[field]);
        } catch (e) {
          updateData[field] = req.body[field].split(',').map(item => item.trim()).filter(item => item);
        }
      }
    }
    
    // Handle slug generation
    if (updateData.name && !updateData.slug) {
      updateData.slug = generateSlug(updateData.name);
    }
    
    // Handle new image upload - store buffer directly in DB
    if (req.file) {
      updateData.image = req.file.buffer;
      updateData.image_url = `/api/images/service/${req.file.generatedFilename}`;
      console.log('New image buffer size:', updateData.image.length, 'bytes');
    }
    
    // Handle boolean fields - convert to integers
    if (updateData.is_popular !== undefined) {
      updateData.is_popular = updateData.is_popular === 'true' || updateData.is_popular === true || updateData.is_popular === 1 ? 1 : 0;
    }
    
    if (updateData.is_active !== undefined) {
      updateData.is_active = updateData.is_active === 'true' || updateData.is_active === true || updateData.is_active === 1 ? 1 : 0;
    }
    
    // Convert numeric fields
    if (updateData.order_position !== undefined) {
      updateData.order_position = parseInt(updateData.order_position) || 0;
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
    
    const updatedService = await Service.update(req.params.id, updateData);
    
    res.status(200).json({
      success: true,
      message: 'Service updated successfully',
      data: updatedService
    });
  } catch (error) {
    console.error('Error updating service:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service',
      error: error.message
    });
  }
};

// Delete service
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    const deleted = await Service.delete(req.params.id);
    
    if (deleted) {
      res.status(200).json({
        success: true,
        message: 'Service deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error deleting service'
      });
    }
  } catch (error) {
    console.error('Error deleting service:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting service',
      error: error.message
    });
  }
};

// Get service statistics
exports.getServiceStats = async (req, res) => {
  try {
    const stats = await Service.getStats();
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

// Get services by category
exports.getServicesByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const services = await Service.getByCategory(category);
    
    res.status(200).json({
      success: true,
      count: services.length,
      data: services
    });
  } catch (error) {
    console.error('Error getting services by category:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services by category',
      error: error.message
    });
  }
};

// Get all categories
exports.getServiceCategories = async (req, res) => {
  try {
    const categories = await Service.getCategories();
    res.status(200).json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Error getting categories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};