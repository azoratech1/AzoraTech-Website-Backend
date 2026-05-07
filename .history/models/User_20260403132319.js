const { pool } = require('../config/database');

class User {
  // Get user by email
  static async getByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, password, role, is_active, email_verified 
       FROM users WHERE email = ?`,
      [email]
    );
    
    if (rows.length === 0) return null;
    return rows[0];
  }
  
  // Verify password (simple comparison - NO HASHING)
  static async verifyPassword(email, password) {
    const user = await this.getByEmail(email);
    if (!user) return null;
    
    // Direct comparison (plain text)
    if (user.password !== password) return null;
    
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
  
  // Update last login
  static async updateLastLogin(id) {
    await pool.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
  }
  
  // Create new user (plain text password)
  static async create(userData) {
    const { name, email, password, role = 'user' } = userData;
    
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, role, created_at, updated_at) 
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [name, email, password, role]
    );
    
    return this.getById(result.insertId);
  }
  
  // Get user by ID
  static async getById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, is_active, email_verified 
       FROM users WHERE id = ?`,
      [id]
    );
    
    if (rows.length === 0) return null;
    return rows[0];
  }
}

module.exports = User;