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

class Course {
  // Get all courses with filtering (without images for performance)
  static async getAll(filters = {}) {
    let query = 'SELECT id, title, subtitle, description, category, duration, students_enrolled, price, rating, featured, trending, tag, tag_class, color, highlights, image_url, created_at, updated_at FROM courses WHERE 1=1';
    const values = [];
    
    if (filters.category && filters.category !== 'all') {
      query += ' AND category = ?';
      values.push(filters.category);
    }
    
    if (filters.featured !== undefined && filters.featured !== '') {
      query += ' AND featured = ?';
      values.push(booleanToInt(filters.featured));
    }
    
    if (filters.trending !== undefined && filters.trending !== '') {
      query += ' AND trending = ?';
      values.push(booleanToInt(filters.trending));
    }
    
    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,
      featured: row.featured === 1,
      trending: row.trending === 1,
      highlights: parseJSONSafe(row.highlights),
      // Don't send binary data in list view for performance
      image: null
    }));
  }
  
  // Get single course by ID (includes image)
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM courses WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],
      featured: rows[0].featured === 1,
      trending: rows[0].trending === 1,
      highlights: parseJSONSafe(rows[0].highlights),
      // Convert binary buffer to base64 for frontend
      image: rows[0].image ? rows[0].image.toString('base64') : null
    };
  }
  
  // Create new course
  static async create(courseData) {
    const {
      title, subtitle, description, category, duration,
      students_enrolled, price, rating, featured, trending,
      tag, tag_class, color, highlights, image, image_url
    } = courseData;
    
    const [result] = await pool.execute(
      `INSERT INTO courses (
        title, subtitle, description, category, duration,
        students_enrolled, price, rating, featured, trending,
        tag, tag_class, color, highlights, image, image_url,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        title || null,
        subtitle || null,
        description || null,
        category || null,
        duration || null,
        students_enrolled || 0,
        price || null,
        rating || 0,
        booleanToInt(featured),
        booleanToInt(trending),
        tag || null,
        tag_class || null,
        color || null,
        highlights ? JSON.stringify(highlights) : null,
        image || null,  // Store buffer directly
        image_url || null
      ]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update course
  static async update(id, courseData) {
    const updates = [];
    const values = [];
    
    const fields = [
      'title', 'subtitle', 'description', 'category', 'duration',
      'students_enrolled', 'price', 'rating', 'tag', 'tag_class', 'color'
    ];
    
    for (const field of fields) {
      if (courseData[field] !== undefined && courseData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(courseData[field]);
      }
    }
    
    // Handle boolean fields separately
    if (courseData.featured !== undefined && courseData.featured !== null) {
      updates.push('featured = ?');
      values.push(booleanToInt(courseData.featured));
    }
    
    if (courseData.trending !== undefined && courseData.trending !== null) {
      updates.push('trending = ?');
      values.push(booleanToInt(courseData.trending));
    }
    
    // Handle highlights
    if (courseData.highlights !== undefined && courseData.highlights !== null) {
      updates.push('highlights = ?');
      values.push(JSON.stringify(courseData.highlights));
    }
    
    // Handle image fields
    if (courseData.image_url !== undefined && courseData.image_url !== null) {
      updates.push('image_url = ?');
      values.push(courseData.image_url);
    }
    
    if (courseData.image !== undefined && courseData.image !== null) {
      updates.push('image = ?');
      values.push(courseData.image);
    }
    
    if (updates.length === 0) return null;
    
    updates.push('updated_at = NOW()');
    values.push(id);
    
    await pool.execute(
      `UPDATE courses SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Delete course
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM courses WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
  
  // Get course statistics
  static async getStats() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM courses');
    const [featured] = await pool.execute('SELECT COUNT(*) as featured FROM courses WHERE featured = 1');
    const [avgRating] = await pool.execute('SELECT AVG(rating) as avg_rating FROM courses WHERE rating > 0');
    
    return {
      total: total[0].total,
      featured: featured[0].featured,
      avgRating: parseFloat(avgRating[0].avg_rating) || 0
    };
  }
}

module.exports = Course;