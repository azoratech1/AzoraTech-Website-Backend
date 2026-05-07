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

class Blog {
  // Get all blogs with filtering
  static async getAll(filters = {}) {
    let query = 'SELECT * FROM blogs WHERE 1=1';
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
    
    if (filters.search) {
      query += ' AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      values.push(searchTerm, searchTerm, searchTerm);
    }
    
    query += ' ORDER BY created_at DESC';
    
    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    const [rows] = await pool.execute(query, values);

    return rows.map(row => ({
      ...row,
      featured: row.featured === 1,
      trending: row.trending === 1,
      tags: parseJSONSafe(row.tags),
      image: row.image ? row.image.toString('base64') : null,
      author_avatar: row.author_avatar ? row.author_avatar.toString('base64') : null
    }));
  }
  
  // Get single blog by ID
  static async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM blogs WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    
    // Increment views
    await pool.execute('UPDATE blogs SET views = views + 1 WHERE id = ?', [id]);

    return {
      ...rows[0],
      featured: rows[0].featured === 1,
      trending: rows[0].trending === 1,
      tags: parseJSONSafe(rows[0].tags),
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
        image, image_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        title || null,
        excerpt || null,
        content || null,
        category || null,
        read_time || null,
        date || new Date().toISOString().split('T')[0],
        author_name || null,
        author_role || null,
        author_avatar || null,
        author_avatar_url || null,
        tags ? JSON.stringify(tags) : null,
        likes || 0,
        comments_count || 0,
        views || 0,
        booleanToInt(featured),
        booleanToInt(trending),
        image || null,
        image_url || null
      ]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update blog
  static async update(id, blogData) {
    const updates = [];
    const values = [];
    
    const textFields = ['title', 'excerpt', 'content', 'category', 'read_time',
      'date', 'author_name', 'author_role'];
    
    for (const field of textFields) {
      if (blogData[field] !== undefined && blogData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(blogData[field]);
      }
    }
    
    // Handle URL fields
    if (blogData.author_avatar_url !== undefined && blogData.author_avatar_url !== null) {
      updates.push('author_avatar_url = ?');
      values.push(blogData.author_avatar_url);
    }
    
    if (blogData.image_url !== undefined && blogData.image_url !== null) {
      updates.push('image_url = ?');
      values.push(blogData.image_url);
    }
    
    // Handle boolean fields
    if (blogData.featured !== undefined && blogData.featured !== null) {
      updates.push('featured = ?');
      values.push(booleanToInt(blogData.featured));
    }
    
    if (blogData.trending !== undefined && blogData.trending !== null) {
      updates.push('trending = ?');
      values.push(booleanToInt(blogData.trending));
    }
    
    // Handle JSON fields
    if (blogData.tags !== undefined && blogData.tags !== null) {
      updates.push('tags = ?');
      values.push(JSON.stringify(blogData.tags));
    }
    
    // Handle binary fields
    if (blogData.author_avatar !== undefined && blogData.author_avatar !== null) {
      updates.push('author_avatar = ?');
      values.push(blogData.author_avatar);
    }
    
    if (blogData.image !== undefined && blogData.image !== null) {
      updates.push('image = ?');
      values.push(blogData.image);
    }
    
    if (updates.length === 0) return null;
    
    updates.push('updated_at = NOW()');
    values.push(id);
    
    await pool.execute(
      `UPDATE blogs SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Delete blog
  static async delete(id) {
    // First delete comments
    await pool.execute('DELETE FROM comments WHERE blog_id = ?', [id]);
    
    // Then delete blog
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
      `INSERT INTO comments (blog_id, author_name, author_email, content, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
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
    const [featured] = await pool.execute('SELECT COUNT(*) as featured FROM blogs WHERE featured = 1');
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
      [parseInt(limit)]
    );

    return rows.map(row => ({
      ...row,
      featured: row.featured === 1,
      trending: row.trending === 1,
      tags: parseJSONSafe(row.tags),
      image: row.image ? row.image.toString('base64') : null,
      author_avatar: row.author_avatar ? row.author_avatar.toString('base64') : null
    }));
  }
}

module.exports = Blog;