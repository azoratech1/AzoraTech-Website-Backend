const { pool } = require('../config/database');

// SAFE JSON PARSER
const parseJSONSafe = (value) => {
  try {
    if (!value) return [];
    if (typeof value !== 'string') return value;
    return JSON.parse(value);
  } catch (err) {
    return value.split(',').map(v => v.trim()).filter(v => v);
  }
};

// Convert boolean to integer for MySQL
const booleanToInt = (value) => {
  if (value === undefined || value === null) return 0;
  return value === true || value === 'true' || value === 1 || value === '1' ? 1 : 0;
};

class Service {
  // Get all services with filtering (without images for performance)
  static async getAll(filters = {}) {
    let query = `SELECT id, name, slug, category, description, short_description, 
                 icon, icon_class, price, duration, features, requirements, 
                 deliverables, process_steps, faqs, is_popular, is_active, 
                 order_position, meta_title, meta_description, image_url, 
                 created_at, updated_at FROM services WHERE 1=1`;
    const values = [];
    
    if (filters.category && filters.category !== 'all') {
      query += ' AND category = ?';
      values.push(filters.category);
    }
    
    if (filters.is_popular !== undefined && filters.is_popular !== '') {
      query += ' AND is_popular = ?';
      values.push(booleanToInt(filters.is_popular));
    }
    
    if (filters.is_active !== undefined && filters.is_active !== '') {
      query += ' AND is_active = ?';
      values.push(booleanToInt(filters.is_active));
    }
    
    if (filters.search && filters.search !== '') {
      query += ' AND (name LIKE ? OR description LIKE ? OR short_description LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      values.push(searchTerm, searchTerm, searchTerm);
    }
    
    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    if (filters.offset && parseInt(filters.offset) > 0) {
      query += ' OFFSET ?';
      values.push(parseInt(filters.offset));
    }
    
    query += ' ORDER BY order_position ASC, created_at DESC';
    
    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,
      is_popular: row.is_popular === 1,
      is_active: row.is_active === 1,
      features: parseJSONSafe(row.features),
      requirements: parseJSONSafe(row.requirements),
      deliverables: parseJSONSafe(row.deliverables),
      process_steps: parseJSONSafe(row.process_steps),
      faqs: parseJSONSafe(row.faqs),
      // Don't send binary data in list view for performance
      image: null
    }));
  }
  
  // Get single service by ID (includes image)
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM services WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],
      is_popular: rows[0].is_popular === 1,
      is_active: rows[0].is_active === 1,
      features: parseJSONSafe(rows[0].features),
      requirements: parseJSONSafe(rows[0].requirements),
      deliverables: parseJSONSafe(rows[0].deliverables),
      process_steps: parseJSONSafe(rows[0].process_steps),
      faqs: parseJSONSafe(rows[0].faqs),
      // Convert binary buffer to base64 for frontend
      image: rows[0].image ? rows[0].image.toString('base64') : null
    };
  }
  
  // Get service by slug (includes image)
  static async getBySlug(slug) {
    const [rows] = await pool.execute('SELECT * FROM services WHERE slug = ?', [slug]);
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],
      is_popular: rows[0].is_popular === 1,
      is_active: rows[0].is_active === 1,
      features: parseJSONSafe(rows[0].features),
      requirements: parseJSONSafe(rows[0].requirements),
      deliverables: parseJSONSafe(rows[0].deliverables),
      process_steps: parseJSONSafe(rows[0].process_steps),
      faqs: parseJSONSafe(rows[0].faqs),
      // Convert binary buffer to base64 for frontend
      image: rows[0].image ? rows[0].image.toString('base64') : null
    };
  }
  
  // Create new service
  static async create(serviceData) {
    const {
      name, slug, category, description, short_description,
      icon, icon_class, price, duration, features, requirements,
      deliverables, process_steps, faqs, is_popular, is_active,
      order_position, meta_title, meta_description, image, image_url
    } = serviceData;
    
    const [result] = await pool.execute(
      `INSERT INTO services (
        name, slug, category, description, short_description,
        icon, icon_class, price, duration, features, requirements,
        deliverables, process_steps, faqs, is_popular, is_active,
        order_position, meta_title, meta_description, image, image_url,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        name || null,
        slug || null,
        category || null,
        description || null,
        short_description || null,
        icon || null,
        icon_class || null,
        price || null,
        duration || null,
        features ? JSON.stringify(features) : null,
        requirements ? JSON.stringify(requirements) : null,
        deliverables ? JSON.stringify(deliverables) : null,
        process_steps ? JSON.stringify(process_steps) : null,
        faqs ? JSON.stringify(faqs) : null,
        booleanToInt(is_popular),
        booleanToInt(is_active),
        order_position || 0,
        meta_title || null,
        meta_description || null,
        image || null,  // Store buffer directly
        image_url || null
      ]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update service
  static async update(id, serviceData) {
    const updates = [];
    const values = [];
    
    const fields = [
      'name', 'slug', 'category', 'description', 'short_description',
      'icon', 'icon_class', 'price', 'duration', 'order_position',
      'meta_title', 'meta_description'
    ];
    
    for (const field of fields) {
      if (serviceData[field] !== undefined && serviceData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(serviceData[field]);
      }
    }
    
    // Handle boolean fields separately
    if (serviceData.is_popular !== undefined && serviceData.is_popular !== null) {
      updates.push('is_popular = ?');
      values.push(booleanToInt(serviceData.is_popular));
    }
    
    if (serviceData.is_active !== undefined && serviceData.is_active !== null) {
      updates.push('is_active = ?');
      values.push(booleanToInt(serviceData.is_active));
    }
    
    // Handle JSON fields
    const jsonFields = ['features', 'requirements', 'deliverables', 'process_steps', 'faqs'];
    for (const field of jsonFields) {
      if (serviceData[field] !== undefined && serviceData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(JSON.stringify(serviceData[field]));
      }
    }
    
    // Handle image fields
    if (serviceData.image_url !== undefined && serviceData.image_url !== null) {
      updates.push('image_url = ?');
      values.push(serviceData.image_url);
    }
    
    if (serviceData.image !== undefined && serviceData.image !== null) {
      updates.push('image = ?');
      values.push(serviceData.image);
    }
    
    // Handle image removal
    if (serviceData.remove_image === true) {
      updates.push('image = ?');
      values.push(null);
      updates.push('image_url = ?');
      values.push(null);
    }
    
    if (updates.length === 0) return null;
    
    updates.push('updated_at = NOW()');
    values.push(id);
    
    await pool.execute(
      `UPDATE services SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Delete service
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM services WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
  
  // Get service statistics
  static async getStats() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM services');
    const [active] = await pool.execute('SELECT COUNT(*) as active FROM services WHERE is_active = 1');
    const [popular] = await pool.execute('SELECT COUNT(*) as popular FROM services WHERE is_popular = 1');
    const [withImages] = await pool.execute('SELECT COUNT(*) as with_images FROM services WHERE image IS NOT NULL');
    
    const [categoryStats] = await pool.execute(`
      SELECT category, COUNT(*) as count 
      FROM services 
      WHERE is_active = 1 
      GROUP BY category
    `);
    
    return {
      total: total[0].total,
      active: active[0].active,
      popular: popular[0].popular,
      withImages: withImages[0].with_images,
      categories: categoryStats
    };
  }
  
  // Get services by category (without images for performance)
  static async getByCategory(category, limit = null) {
    let query = `SELECT id, name, slug, category, description, short_description,
                 icon, icon_class, price, duration, features, is_popular,
                 order_position, image_url, created_at 
                 FROM services 
                 WHERE category = ? AND is_active = 1 
                 ORDER BY order_position ASC, created_at DESC`;
    
    const values = [category];
    
    if (limit && parseInt(limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(limit));
    }
    
    const [rows] = await pool.execute(query, values);
    
    return rows.map(row => ({
      ...row,
      is_popular: row.is_popular === 1,
      features: parseJSONSafe(row.features),
      image: null
    }));
  }
  
  // Get all unique categories
  static async getCategories() {
    const [rows] = await pool.execute(
      'SELECT DISTINCT category FROM services WHERE category IS NOT NULL AND is_active = 1 ORDER BY category'
    );
    return rows.map(row => row.category);
  }
  
  // Get popular services (without images for performance)
  static async getPopular(limit = 6) {
    const [rows] = await pool.execute(
      `SELECT id, name, slug, category, short_description, icon, 
              icon_class, price, duration, is_popular, image_url
       FROM services 
       WHERE is_popular = 1 AND is_active = 1 
       ORDER BY order_position ASC 
       LIMIT ?`,
      [limit]
    );
    
    return rows.map(row => ({
      ...row,
      is_popular: row.is_popular === 1,
      image: null
    }));
  }
  
  // Update service image only
  static async updateImage(id, imageBuffer, imageUrl) {
    const [result] = await pool.execute(
      'UPDATE services SET image = ?, image_url = ?, updated_at = NOW() WHERE id = ?',
      [imageBuffer, imageUrl, id]
    );
    
    if (result.affectedRows > 0) {
      return this.getById(id);
    }
    return null;
  }
  
  // Remove service image
  static async removeImage(id) {
    const [result] = await pool.execute(
      'UPDATE services SET image = NULL, image_url = NULL, updated_at = NOW() WHERE id = ?',
      [id]
    );
    
    return result.affectedRows > 0;
  }
  
  // Bulk update order positions
  static async updateOrderPositions(updates) {
    // updates should be an array of {id, order_position}
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      for (const item of updates) {
        await connection.execute(
          'UPDATE services SET order_position = ? WHERE id = ?',
          [item.order_position, item.id]
        );
      }
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
  
  // Search services
  static async search(searchTerm, filters = {}) {
    let query = `SELECT id, name, slug, category, short_description, 
                 icon, price, duration, is_popular, image_url
                 FROM services 
                 WHERE is_active = 1 
                 AND (name LIKE ? OR description LIKE ? OR short_description LIKE ?)`;
    
    const values = [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`];
    
    if (filters.category && filters.category !== 'all') {
      query += ' AND category = ?';
      values.push(filters.category);
    }
    
    if (filters.is_popular !== undefined && filters.is_popular !== '') {
      query += ' AND is_popular = ?';
      values.push(booleanToInt(filters.is_popular));
    }
    
    query += ' ORDER BY order_position ASC, created_at DESC';
    
    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    const [rows] = await pool.execute(query, values);
    
    return rows.map(row => ({
      ...row,
      is_popular: row.is_popular === 1,
      image: null
    }));
  }
}

module.exports = Service;