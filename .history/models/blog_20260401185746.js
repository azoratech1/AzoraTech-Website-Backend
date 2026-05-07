const { pool } = require('../config/database');

// ✅ SAFE JSON PARSER (GLOBAL HELPER)
const parseJSONSafe = (value) => {
  try {
    if (!value) return [];

    // If already array/object
    if (typeof value !== 'string') return value;

    return JSON.parse(value);
  } catch (err) {
    // fallback if it's comma-separated string
    return value.split(',').map(v => v.trim());
  }
};

class Blog {
  // Get all blogs with filtering
  static async getAll(filters = {}) {
    let query = 'SELECT * FROM blogs WHERE 1=1';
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
    
    if (filters.search) {
      query += ' AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      values.push(searchTerm, searchTerm, searchTerm);
    }
    
    query += ' ORDER BY created_at DESC';
    
    if (filters.limit) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,

      // ✅ FIXED (NO MORE CRASH)
      tags: parseJSONSafe(row.tags),

      highlights: parseJSONSafe(row.highlights),

      image: row.image ? row.image.toString('base64') : null,
      author_avatar: row.author_avatar ? row.author_avatar.toString('base64') : null
    }));
  }
  
  // Get single blog by ID
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM blogs WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    
    await pool.execute('UPDATE blogs SET views = views + 1 WHERE id = ?', [id]);

    return {
      ...rows[0],

      // ✅ FIXED
      tags: parseJSONSafe(rows[0].tags),
      highlights: parseJSONSafe(rows[0].highlights),

      image: rows[0].image ? rows[0].image.toString('base64') : null,
      author_avatar: rows[0].author_avatar ? rows[0].author_avatar.toString('base64') : null
    };
  }
  
  // Create new blog
  static async create(blogData) {
    const {
      title, excerpt, content, category, read_time, date,
      author_name, author_role, author_avatar, author_avatar_url,
      tags, likes, comments_count, views, featured, trending,
      image, image_url
    } = blogData;
    
    const [result] = await pool.execute(
      `INSERT INTO blogs (
        title, excerpt, content, category, read_time, date,
        author_name, author_role, author_avatar, author_avatar_url,
        tags, likes, comments_count, views, featured, trending,
        image, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, excerpt, content, category, read_time, date,
        author_name, author_role, author_avatar, author_avatar_url,

        // ✅ ALWAYS STORE JSON PROPERLY
        tags ? JSON.stringify(tags) : null,

        likes || 0, comments_count || 0, views || 0,
        featured || false, trending || false,
        image, image_url
      ]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update blog
  static async update(id, blogData) {
    const updates = [];
    const values = [];
    
    const fields = ['title', 'excerpt', 'content', 'category', 'read_time',
      'date', 'author_name', 'author_role', 'author_avatar_url', 'image_url',
      'featured', 'trending'];
    
    for (const field of fields) {
      if (blogData[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(blogData[field]);
      }
    }
    
    if (blogData.tags) {
      updates.push('tags = ?');
      values.push(JSON.stringify(blogData.tags)); // ✅ SAFE
    }
    
    if (blogData.author_avatar) {
      updates.push('author_avatar = ?');
      values.push(blogData.author_avatar);
    }
    
    if (blogData.image) {
      updates.push('image = ?');
      values.push(blogData.image);
    }
    
    if (updates.length === 0) return null;
    
    values.push(id);
    await pool.execute(
      `UPDATE blogs SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Delete blog
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM blogs WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
  
  // Like/Unlike blog
  static async toggleLike(id, increment = true) {
    const operation = increment ? '+' : '-';
    await pool.execute(
      `UPDATE blogs SET likes = likes ${operation} 1 WHERE id = ?`,
      [id]
    );
    return this.getById(id);
  }
  
  // Add comment
  static async addComment(blogId, commentData) {
    const { author_name, author_email, content } = commentData;
    
    await pool.execute(
      `INSERT INTO comments (blog_id, author_name, author_email, content)
       VALUES (?, ?, ?, ?)`,
      [blogId, author_name, author_email, content]
    );
    
    await pool.execute(
      `UPDATE blogs SET comments_count = comments_count + 1 WHERE id = ?`,
      [blogId]
    );
    
    return this.getComments(blogId);
  }
  
  // Get comments
  static async getComments(blogId) {
    const [rows] = await pool.execute(
      `SELECT * FROM comments WHERE blog_id = ? ORDER BY created_at DESC`,
      [blogId]
    );
    return rows;
  }
  
  // Stats
  static async getStats() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM blogs');
    const [featured] = await pool.execute('SELECT COUNT(*) as featured FROM blogs WHERE featured = true');
    const [totalViews] = await pool.execute('SELECT SUM(views) as total_views FROM blogs');
    
    return {
      total: total[0].total,
      featured: featured[0].featured,
      totalViews: totalViews[0].total_views || 0
    };
  }
  
  // Popular blogs
  static async getPopular(limit = 5) {
    const [rows] = await pool.execute(
      'SELECT * FROM blogs ORDER BY views DESC LIMIT ?',
      [limit]
    );

    return rows.map(row => ({
      ...row,

      // ✅ FIXED
      tags: parseJSONSafe(row.tags),

      image: row.image ? row.image.toString('base64') : null
    }));
  }
}

module.exports = Blog;