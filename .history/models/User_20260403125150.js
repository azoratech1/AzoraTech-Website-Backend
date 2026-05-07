const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // Get user by email
  static async getByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, password_hash, role, avatar_url, 
              is_active, email_verified, last_login, created_at, updated_at 
       FROM users WHERE email = ?`,
      [email]
    );
    
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],
      is_active: rows[0].is_active === 1,
      email_verified: rows[0].email_verified === 1
    };
  }
  
  // Get user by ID
  static async getById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, avatar_url, is_active, 
              email_verified, last_login, created_at, updated_at 
       FROM users WHERE id = ?`,
      [id]
    );
    
    if (rows.length === 0) return null;
    
    return {
      ...rows[0],
      is_active: rows[0].is_active === 1,
      email_verified: rows[0].email_verified === 1
    };
  }
  
  // Create new user
  static async create(userData) {
    const {
      name,
      email,
      password,
      role = 'user',
      avatar_url = null
    } = userData;
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, role, avatar_url, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [name, email, password_hash, role, avatar_url]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update user
  static async update(id, userData) {
    const updates = [];
    const values = [];
    
    if (userData.name !== undefined) {
      updates.push('name = ?');
      values.push(userData.name);
    }
    
    if (userData.email !== undefined) {
      updates.push('email = ?');
      values.push(userData.email);
    }
    
    if (userData.avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      values.push(userData.avatar_url);
    }
    
    if (userData.role !== undefined) {
      updates.push('role = ?');
      values.push(userData.role);
    }
    
    if (userData.is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(userData.is_active ? 1 : 0);
    }
    
    if (updates.length === 0) return null;
    
    updates.push('updated_at = NOW()');
    values.push(id);
    
    await pool.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Update last login
  static async updateLastLogin(id) {
    await pool.execute(
      'UPDATE users SET last_login = NOW() WHERE id = ?',
      [id]
    );
  }
  
  // Change password
  static async changePassword(id, currentPassword, newPassword) {
    const user = await this.getById(id);
    if (!user) return false;
    
    // Get user with password hash
    const [rows] = await pool.execute(
      'SELECT password_hash FROM users WHERE id = ?',
      [id]
    );
    
    const isValid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!isValid) return false;
    
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(newPassword, salt);
    
    await pool.execute(
      'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
      [password_hash, id]
    );
    
    return true;
  }
  
  // Verify password for login
  static async verifyPassword(email, password) {
    const user = await this.getByEmail(email);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return null;
    
    // Remove password_hash from response
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
  
  // Get all users (admin)
  static async getAll(filters = {}) {
    let query = 'SELECT id, name, email, role, avatar_url, is_active, email_verified, last_login, created_at FROM users WHERE 1=1';
    const values = [];
    
    if (filters.role && filters.role !== 'all') {
      query += ' AND role = ?';
      values.push(filters.role);
    }
    
    if (filters.is_active !== undefined && filters.is_active !== '') {
      query += ' AND is_active = ?';
      values.push(filters.is_active === 'true' ? 1 : 0);
    }
    
    if (filters.search) {
      query += ' AND (name LIKE ? OR email LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      values.push(searchTerm, searchTerm);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [rows] = await pool.execute(query, values);
    
    return rows.map(row => ({
      ...row,
      is_active: row.is_active === 1,
      email_verified: row.email_verified === 1
    }));
  }
  
  // Delete user
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
  
  // Get user stats
  static async getStats() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM users');
    const [active] = await pool.execute('SELECT COUNT(*) as active FROM users WHERE is_active = 1');
    const [admins] = await pool.execute('SELECT COUNT(*) as admins FROM users WHERE role = "admin"');
    const [recent] = await pool.execute(
      'SELECT COUNT(*) as recent FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
    );
    
    return {
      total: total[0].total,
      active: active[0].active,
      admins: admins[0].admins,
      recent: recent[0].recent
    };
  }
}

module.exports = User;