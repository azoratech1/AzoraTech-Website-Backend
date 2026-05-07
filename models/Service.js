// ============================================================
// Service.js — Fixed model (image included in getAll as base64)
// ============================================================
const { pool } = require('../config/database');

const parseJSONSafe = (value) => {
  try {
    if (!value) return [];
    if (typeof value !== 'string') return value;
    return JSON.parse(value);
  } catch (err) {
    return value.split(',').map(v => v.trim()).filter(v => v);
  }
};

const booleanToInt = (value) => {
  if (value === undefined || value === null) return 0;
  return value === true || value === 'true' || value === 1 || value === '1' ? 1 : 0;
};

// ✅ Helper: convert raw DB row image buffer → base64 string
const toBase64Image = (imageBuffer) => {
  if (!imageBuffer) return null;
  if (typeof imageBuffer === 'string') return imageBuffer; // already base64
  if (Buffer.isBuffer(imageBuffer)) return imageBuffer.toString('base64');
  return null;
};

class Service {
  // ✅ getAll now includes image as base64
  static async getAll(filters = {}) {
    // ✅ Added `image` to SELECT so frontend can display it
    let query = `SELECT id, name, slug, category, description, short_description, 
                 icon, icon_class, price, duration, features, requirements, 
                 deliverables, process_steps, faqs, is_popular, is_active, 
                 order_position, meta_title, meta_description, image, image_url, 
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

    query += ' ORDER BY order_position ASC, created_at DESC';

    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }

    if (filters.offset && parseInt(filters.offset) > 0) {
      query += ' OFFSET ?';
      values.push(parseInt(filters.offset));
    }

    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,
      is_popular:    row.is_popular === 1,
      is_active:     row.is_active  === 1,
      features:      parseJSONSafe(row.features),
      requirements:  parseJSONSafe(row.requirements),
      deliverables:  parseJSONSafe(row.deliverables),
      process_steps: parseJSONSafe(row.process_steps),
      faqs:          parseJSONSafe(row.faqs),
      // ✅ Convert buffer → base64 so frontend can render <img src="data:image/...">
      image: toBase64Image(row.image),
    }));
  }

  // Get single service by ID (includes image)
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM services WHERE id = ?', [id]);
    if (rows.length === 0) return null;

    return {
      ...rows[0],
      is_popular:    rows[0].is_popular === 1,
      is_active:     rows[0].is_active  === 1,
      features:      parseJSONSafe(rows[0].features),
      requirements:  parseJSONSafe(rows[0].requirements),
      deliverables:  parseJSONSafe(rows[0].deliverables),
      process_steps: parseJSONSafe(rows[0].process_steps),
      faqs:          parseJSONSafe(rows[0].faqs),
      image: toBase64Image(rows[0].image), // ✅
    };
  }

  // Get service by slug (includes image)
  static async getBySlug(slug) {
    const [rows] = await pool.execute('SELECT * FROM services WHERE slug = ?', [slug]);
    if (rows.length === 0) return null;

    return {
      ...rows[0],
      is_popular:    rows[0].is_popular === 1,
      is_active:     rows[0].is_active  === 1,
      features:      parseJSONSafe(rows[0].features),
      requirements:  parseJSONSafe(rows[0].requirements),
      deliverables:  parseJSONSafe(rows[0].deliverables),
      process_steps: parseJSONSafe(rows[0].process_steps),
      faqs:          parseJSONSafe(rows[0].faqs),
      image: toBase64Image(rows[0].image), // ✅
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
        name             || null,
        slug             || null,
        category         || null,
        description      || null,
        short_description|| null,
        icon             || null,
        icon_class       || null,
        price            || null,
        duration         || null,
        features         ? JSON.stringify(features)      : null,
        requirements     ? JSON.stringify(requirements)  : null,
        deliverables     ? JSON.stringify(deliverables)  : null,
        process_steps    ? JSON.stringify(process_steps) : null,
        faqs             ? JSON.stringify(faqs)          : null,
        booleanToInt(is_popular),
        booleanToInt(is_active),
        order_position   || 0,
        meta_title       || null,
        meta_description || null,
        image            || null,   // raw Buffer
        image_url        || null,
      ]
    );

    return this.getById(result.insertId);
  }

  // Update service
  static async update(id, serviceData) {
    const updates = [];
    const values  = [];

    const scalarFields = [
      'name', 'slug', 'category', 'description', 'short_description',
      'icon', 'icon_class', 'price', 'duration', 'order_position',
      'meta_title', 'meta_description',
    ];

    for (const field of scalarFields) {
      if (serviceData[field] !== undefined && serviceData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(serviceData[field]);
      }
    }

    if (serviceData.is_popular !== undefined && serviceData.is_popular !== null) {
      updates.push('is_popular = ?');
      values.push(booleanToInt(serviceData.is_popular));
    }

    if (serviceData.is_active !== undefined && serviceData.is_active !== null) {
      updates.push('is_active = ?');
      values.push(booleanToInt(serviceData.is_active));
    }

    const jsonFields = ['features', 'requirements', 'deliverables', 'process_steps', 'faqs', 'highlights'];
    for (const field of jsonFields) {
      if (serviceData[field] !== undefined && serviceData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(JSON.stringify(serviceData[field]));
      }
    }

    // ✅ Handle image — store buffer, clear image_url (it's stored in DB not filesystem)
    if (serviceData.image !== undefined) {
      updates.push('image = ?');
      values.push(serviceData.image); // Buffer or null
    }

    if (serviceData.image_url !== undefined) {
      updates.push('image_url = ?');
      values.push(serviceData.image_url);
    }

    if (updates.length === 0) return this.getById(id);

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
    const [total]      = await pool.execute('SELECT COUNT(*) as total FROM services');
    const [active]     = await pool.execute('SELECT COUNT(*) as active FROM services WHERE is_active = 1');
    const [popular]    = await pool.execute('SELECT COUNT(*) as popular FROM services WHERE is_popular = 1');
    const [withImages] = await pool.execute('SELECT COUNT(*) as with_images FROM services WHERE image IS NOT NULL');
    const [catStats]   = await pool.execute(
      'SELECT category, COUNT(*) as count FROM services WHERE is_active = 1 GROUP BY category'
    );

    return {
      total:      total[0].total,
      active:     active[0].active,
      popular:    popular[0].popular,
      withImages: withImages[0].with_images,
      categories: catStats,
    };
  }

  // Get services by category
  static async getByCategory(category, limit = null) {
    let query = `SELECT id, name, slug, category, description, short_description,
                 icon, icon_class, price, duration, features, is_popular,
                 order_position, image, image_url, created_at 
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
      features:   parseJSONSafe(row.features),
      image:      toBase64Image(row.image), // ✅
    }));
  }

  // Get unique categories
  static async getCategories() {
    const [rows] = await pool.execute(
      'SELECT DISTINCT category FROM services WHERE category IS NOT NULL AND is_active = 1 ORDER BY category'
    );
    return rows.map(row => row.category);
  }

  // Get popular services
  static async getPopular(limit = 6) {
    const [rows] = await pool.execute(
      `SELECT id, name, slug, category, short_description, icon, 
              icon_class, price, duration, is_popular, image, image_url
       FROM services 
       WHERE is_popular = 1 AND is_active = 1 
       ORDER BY order_position ASC 
       LIMIT ?`,
      [limit]
    );

    return rows.map(row => ({
      ...row,
      is_popular: row.is_popular === 1,
      image: toBase64Image(row.image), // ✅
    }));
  }

  // Update image only
  static async updateImage(id, imageBuffer, imageUrl) {
    const [result] = await pool.execute(
      'UPDATE services SET image = ?, image_url = ?, updated_at = NOW() WHERE id = ?',
      [imageBuffer, imageUrl, id]
    );
    if (result.affectedRows > 0) return this.getById(id);
    return null;
  }

  // Remove image
  static async removeImage(id) {
    const [result] = await pool.execute(
      'UPDATE services SET image = NULL, image_url = NULL, updated_at = NOW() WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  // Bulk update order positions
  static async updateOrderPositions(updates) {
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
                 icon, price, duration, is_popular, image, image_url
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
      image: toBase64Image(row.image), // ✅
    }));
  }
}

module.exports = Service;