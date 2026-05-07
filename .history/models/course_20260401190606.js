const { pool } = require('../config/database');

// ✅ SAFE JSON PARSER (IMPORTANT)
const parseJSONSafe = (value) => {
  try {
    if (!value) return [];

    // Already array/object
    if (typeof value !== 'string') return value;

    return JSON.parse(value);
  } catch (err) {
    // fallback for comma-separated string
    return value.split(',').map(v => v.trim());
  }
};

class Course {
  // Get all courses with filtering
  static async getAll(filters = {}) {
    let query = 'SELECT * FROM courses WHERE 1=1';
    const values = [];
    
    if (filters.category && filters.category !== 'all') {
      query += ' AND category = ?';
      values.push(filters.category);
    }
    
    if (filters.featured !== undefined) {
      query += ' AND featured = ?';
      values.push(filters.featured);
    }
    
    if (filters.trending !== undefined) {
      query += ' AND trending = ?';
      values.push(filters.trending);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,

      // ✅ FIXED (NO CRASH NOW)
      highlights: parseJSONSafe(row.highlights),

      image: row.image ? row.image.toString('base64') : null
    }));
  }
  
  // Get single course by ID
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM courses WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],

      // ✅ FIXED
      highlights: parseJSONSafe(rows[0].highlights),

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
        tag, tag_class, color, highlights, image, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, subtitle, description, category, duration,
        students_enrolled || 0, price || 0, rating || 0,
        featured || false, trending || false, tag, tag_class,
        color,

        // ✅ ALWAYS STORE JSON PROPERLY
        highlights ? JSON.stringify(highlights) : null,

        image, image_url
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
      'students_enrolled', 'price', 'rating', 'featured', 'trending',
      'tag', 'tag_class', 'color', 'image_url'
    ];
    
    for (const field of fields) {
      if (courseData[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(courseData[field]);
      }
    }
    
    if (courseData.highlights) {
      updates.push('highlights = ?');

      // ✅ SAFE STORE
      values.push(JSON.stringify(courseData.highlights));
    }
    
    if (courseData.image) {
      updates.push('image = ?');
      values.push(courseData.image);
    }
    
    if (updates.length === 0) return null;
    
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
    const [featured] = await pool.execute('SELECT COUNT(*) as featured FROM courses WHERE featured = true');
    const [avgRating] = await pool.execute('SELECT AVG(rating) as avg_rating FROM courses');
    
    return {
      total: total[0].total,
      featured: featured[0].featured,
      avgRating: avgRating[0].avg_rating || 0
    };
  }
}

module.exports = Course;