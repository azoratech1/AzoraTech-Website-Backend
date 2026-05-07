// ============================================================
// Course.js — Fixed model (image included in getAll as base64)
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

class Course {
  // ✅ getAll now includes image as base64
  static async getAll(filters = {}) {
    // ✅ Added `image` to SELECT
    let query = `SELECT id, title, subtitle, description, category, duration,
                 students_enrolled, price, rating, featured, trending,
                 tag, tag_class, color, highlights, image, image_url,
                 created_at, updated_at FROM courses WHERE 1=1`;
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
      featured:   row.featured  === 1,
      trending:   row.trending  === 1,
      highlights: parseJSONSafe(row.highlights),
      // ✅ Convert buffer → base64
      image: toBase64Image(row.image),
    }));
  }

  // Get single course by ID (includes image)
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM courses WHERE id = ?', [id]);
    if (rows.length === 0) return null;

    return {
      ...rows[0],
      featured:   rows[0].featured  === 1,
      trending:   rows[0].trending  === 1,
      highlights: parseJSONSafe(rows[0].highlights),
      image: toBase64Image(rows[0].image), // ✅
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
        title             || null,
        subtitle          || null,
        description       || null,
        category          || null,
        duration          || null,
        students_enrolled || 0,
        price             || null,
        rating            || 0,
        booleanToInt(featured),
        booleanToInt(trending),
        tag               || null,
        tag_class         || null,
        color             || null,
        highlights        ? JSON.stringify(highlights) : null,
        image             || null,  // raw Buffer
        image_url         || null,
      ]
    );

    return this.getById(result.insertId);
  }

  // Update course
  static async update(id, courseData) {
    const updates = [];
    const values  = [];

    const scalarFields = [
      'title', 'subtitle', 'description', 'category', 'duration',
      'students_enrolled', 'price', 'rating', 'tag', 'tag_class', 'color',
    ];

    for (const field of scalarFields) {
      if (courseData[field] !== undefined && courseData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(courseData[field]);
      }
    }

    if (courseData.featured !== undefined && courseData.featured !== null) {
      updates.push('featured = ?');
      values.push(booleanToInt(courseData.featured));
    }

    if (courseData.trending !== undefined && courseData.trending !== null) {
      updates.push('trending = ?');
      values.push(booleanToInt(courseData.trending));
    }

    if (courseData.highlights !== undefined && courseData.highlights !== null) {
      updates.push('highlights = ?');
      values.push(JSON.stringify(courseData.highlights));
    }

    // ✅ Handle image update — store buffer
    if (courseData.image !== undefined) {
      updates.push('image = ?');
      values.push(courseData.image); // Buffer or null
    }

    if (courseData.image_url !== undefined) {
      updates.push('image_url = ?');
      values.push(courseData.image_url);
    }

    if (updates.length === 0) return this.getById(id);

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
    const [total]     = await pool.execute('SELECT COUNT(*) as total FROM courses');
    const [featured]  = await pool.execute('SELECT COUNT(*) as featured FROM courses WHERE featured = 1');
    const [avgRating] = await pool.execute('SELECT AVG(rating) as avg_rating FROM courses WHERE rating > 0');

    return {
      total:     total[0].total,
      featured:  featured[0].featured,
      avgRating: parseFloat(avgRating[0].avg_rating) || 0,
    };
  }
}

module.exports = Course;