const Service = require('../models/Service');
const { validationResult } = require('express-validator');

// Helper function to generate slug from name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

// ✅ Helper: safely extract image buffer and mime type from req.file
const extractImageData = (file) => {
  if (!file) return { imageBuffer: null, imageUrl: null };

  // memoryStorage gives buffer directly
  const imageBuffer = file.buffer || null;
  const mimeType    = file.mimetype || 'image/jpeg';
  // Store a data-URL-style string as a virtual reference (optional, for logging)
  const imageUrl    = imageBuffer
    ? `data:${mimeType};base64,[stored-in-db]`
    : null;

  console.log('📷 Image received:', {
    originalname: file.originalname,
    mimetype:     mimeType,
    size:         imageBuffer ? imageBuffer.length : 0,
  });

  return { imageBuffer, imageUrl };
};

// ─── Get all services ──────────────────────────────────────────────────────

exports.getAllServices = async (req, res) => {
  try {
    const { category, is_popular, is_active, search, limit, offset } = req.query;
    const filters = { category, is_popular, is_active, search, limit, offset };

    const services = await Service.getAll(filters);

    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    console.error('Error getting services:', error);
    res.status(500).json({ success: false, message: 'Error fetching services', error: error.message });
  }
};

// ─── Get by ID ─────────────────────────────────────────────────────────────

exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    res.status(200).json({ success: true, data: service });
  } catch (error) {
    console.error('Error getting service:', error);
    res.status(500).json({ success: false, message: 'Error fetching service', error: error.message });
  }
};

// ─── Get by slug ───────────────────────────────────────────────────────────

exports.getServiceBySlug = async (req, res) => {
  try {
    const service = await Service.getBySlug(req.params.slug);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    res.status(200).json({ success: true, data: service });
  } catch (error) {
    console.error('Error getting service by slug:', error);
    res.status(500).json({ success: false, message: 'Error fetching service', error: error.message });
  }
};

// ─── Create service ────────────────────────────────────────────────────────

exports.createService = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    console.log('📥 Create service body:', req.body);
    console.log('📎 File:', req.file ? req.file.originalname : 'No file');

    // ✅ Extract image using fixed helper
    const { imageBuffer, imageUrl } = extractImageData(req.file);

    // Parse JSON array fields
    const parseJSONField = (field) => {
      if (!req.body[field]) return [];
      try {
        return JSON.parse(req.body[field]);
      } catch (e) {
        return req.body[field].split(',').map(item => item.trim()).filter(item => item);
      }
    };

    // Auto-generate slug if not provided
    const slug = req.body.slug || (req.body.name ? generateSlug(req.body.name) : '');

    // ✅ Parse booleans consistently
    const parseBool = (val) =>
      val === 'true' || val === true || val === 1 || val === '1' ? 1 : 0;

    const serviceData = {
      name:              req.body.name              || '',
      slug,
      category:          req.body.category          || '',
      description:       req.body.description       || '',
      short_description: req.body.short_description || '',
      icon:              req.body.icon              || '',
      icon_class:        req.body.icon_class        || '',
      price:             req.body.price             || '',
      duration:          req.body.duration          || '',
      features:          parseJSONField('features'),
      requirements:      parseJSONField('requirements'),
      deliverables:      parseJSONField('deliverables'),
      process_steps:     parseJSONField('process_steps'),
      faqs:              parseJSONField('faqs'),
      highlights:        parseJSONField('highlights'),
      is_popular:        parseBool(req.body.is_popular),
      is_active:         parseBool(req.body.is_active),
      order_position:    parseInt(req.body.order_position) || 0,
      meta_title:        req.body.meta_title        || '',
      meta_description:  req.body.meta_description  || '',
      // ✅ Store raw buffer in DB, not a fake filename path
      image:             imageBuffer,
      image_url:         imageUrl,
    };

    console.log('💾 Saving service:', {
      name:      serviceData.name,
      slug:      serviceData.slug,
      category:  serviceData.category,
      hasImage:  !!serviceData.image,
      imageSize: serviceData.image ? serviceData.image.length : 0,
    });

    const service = await Service.create(serviceData);
    if (!service) throw new Error('Failed to create service');

    res.status(201).json({ success: true, message: 'Service created successfully', data: service });
  } catch (error) {
    console.error('Error creating service:', error);
    res.status(500).json({ success: false, message: 'Error creating service', error: error.message });
  }
};

// ─── Update service ────────────────────────────────────────────────────────

exports.updateService = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    console.log('✏️  Update service ID:', req.params.id);
    console.log('📥 Body keys:', Object.keys(req.body));
    console.log('📎 File:', req.file ? req.file.originalname : 'No new image');

    const updateData = { ...req.body };

    // Parse JSON array fields if present
    const jsonFields = ['features', 'requirements', 'deliverables', 'process_steps', 'faqs', 'highlights'];
    for (const field of jsonFields) {
      if (req.body[field]) {
        try {
          updateData[field] = JSON.parse(req.body[field]);
        } catch (e) {
          updateData[field] = req.body[field].split(',').map(item => item.trim()).filter(item => item);
        }
      }
    }

    // Auto-generate slug from name if name changed but slug not provided
    if (updateData.name && !updateData.slug) {
      updateData.slug = generateSlug(updateData.name);
    }

    // ✅ Handle image upload — use buffer directly, no filename needed
    if (req.file) {
      const { imageBuffer, imageUrl } = extractImageData(req.file);
      updateData.image     = imageBuffer;  // ✅ raw Buffer stored in DB
      updateData.image_url = imageUrl;
    } else {
      // No new file — don't touch existing image in DB
      delete updateData.image;
      delete updateData.image_url;
    }

    // Handle explicit image removal
    if (req.body.remove_image === 'true' || req.body.remove_image === true) {
      updateData.image     = null;
      updateData.image_url = null;
      console.log('🗑️  Image removal requested');
    }

    // ✅ Parse boolean fields
    const parseBool = (val) =>
      val === 'true' || val === true || val === 1 || val === '1' ? 1 : 0;

    if (updateData.is_popular !== undefined) updateData.is_popular = parseBool(updateData.is_popular);
    if (updateData.is_active  !== undefined) updateData.is_active  = parseBool(updateData.is_active);

    // Parse numeric fields
    if (updateData.order_position !== undefined) {
      updateData.order_position = parseInt(updateData.order_position) || 0;
    }

    // Clean up undefined/null values (but keep explicitly-null image removal)
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) delete updateData[key];
    });

    // Remove the raw string flag after processing
    delete updateData.remove_image;

    console.log('💾 Final update keys:', Object.keys(updateData));
    if (updateData.image) {
      console.log('📷 Updating with new image, size:', updateData.image.length, 'bytes');
    }

    const updatedService = await Service.update(req.params.id, updateData);

    res.status(200).json({ success: true, message: 'Service updated successfully', data: updatedService });
  } catch (error) {
    console.error('Error updating service:', error);
    res.status(500).json({ success: false, message: 'Error updating service', error: error.message });
  }
};

// ─── Delete service ────────────────────────────────────────────────────────

exports.deleteService = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    const deleted = await Service.delete(req.params.id);

    if (deleted) {
      res.status(200).json({ success: true, message: 'Service deleted successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Error deleting service' });
    }
  } catch (error) {
    console.error('Error deleting service:', error);
    res.status(500).json({ success: false, message: 'Error deleting service', error: error.message });
  }
};

// ─── Stats ─────────────────────────────────────────────────────────────────

exports.getServiceStats = async (req, res) => {
  try {
    const stats = await Service.getStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ success: false, message: 'Error fetching statistics', error: error.message });
  }
};

// ─── By category ───────────────────────────────────────────────────────────

exports.getServicesByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { limit } = req.query;
    const services = await Service.getByCategory(category, limit);

    res.status(200).json({ success: true, count: services.length, data: services });
  } catch (error) {
    console.error('Error getting services by category:', error);
    res.status(500).json({ success: false, message: 'Error fetching services by category', error: error.message });
  }
};

// ─── Categories list ───────────────────────────────────────────────────────

exports.getServiceCategories = async (req, res) => {
  try {
    const categories = await Service.getCategories();
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error('Error getting categories:', error);
    res.status(500).json({ success: false, message: 'Error fetching categories', error: error.message });
  }
};

// ─── Popular services ──────────────────────────────────────────────────────

exports.getPopularServices = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    const services = await Service.getPopular(limit);

    res.status(200).json({ success: true, count: services.length, data: services });
  } catch (error) {
    console.error('Error getting popular services:', error);
    res.status(500).json({ success: false, message: 'Error fetching popular services', error: error.message });
  }
};

// ─── Update image only ─────────────────────────────────────────────────────

exports.updateServiceImage = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    // ✅ Use buffer directly
    const { imageBuffer, imageUrl } = extractImageData(req.file);
    const updatedService = await Service.updateImage(req.params.id, imageBuffer, imageUrl);

    res.status(200).json({ success: true, message: 'Service image updated successfully', data: updatedService });
  } catch (error) {
    console.error('Error updating service image:', error);
    res.status(500).json({ success: false, message: 'Error updating service image', error: error.message });
  }
};

// ─── Remove image ──────────────────────────────────────────────────────────

exports.removeServiceImage = async (req, res) => {
  try {
    const service = await Service.getById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    const removed = await Service.removeImage(req.params.id);

    if (removed) {
      res.status(200).json({ success: true, message: 'Service image removed successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Error removing service image' });
    }
  } catch (error) {
    console.error('Error removing service image:', error);
    res.status(500).json({ success: false, message: 'Error removing service image', error: error.message });
  }
};

// ─── Bulk update order positions ───────────────────────────────────────────

exports.updateOrderPositions = async (req, res) => {
  try {
    const { updates } = req.body;

    if (!updates || !Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid updates data' });
    }

    await Service.updateOrderPositions(updates);

    res.status(200).json({ success: true, message: 'Order positions updated successfully' });
  } catch (error) {
    console.error('Error updating order positions:', error);
    res.status(500).json({ success: false, message: 'Error updating order positions', error: error.message });
  }
};

// ─── Search services ───────────────────────────────────────────────────────

exports.searchServices = async (req, res) => {
  try {
    const { q, category, is_popular, limit } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({ success: false, message: 'Search query is required' });
    }

    const filters = { category, is_popular, limit };
    const services = await Service.search(q.trim(), filters);

    res.status(200).json({ success: true, count: services.length, query: q, data: services });
  } catch (error) {
    console.error('Error searching services:', error);
    res.status(500).json({ success: false, message: 'Error searching services', error: error.message });
  }
};