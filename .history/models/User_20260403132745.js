const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // Get user by email
  static async getByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, password, role, is_active, created_at 
       FROM users WHERE email = ?`,
      [email]
    );
    return rows[0] || null;
  }
  
  // Get user by ID
  static async getById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, is_active, created_at 
       FROM users WHERE id = ?`,
      [id]
    );
    return rows[0] || null;
  }
  
  // Create new user
  static async create(userData) {
    const { name, email, password, role = 'user' } = userData;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, role, created_at, updated_at) 
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [name, email, hashedPassword, role]
    );
    
    return this.getById(result.insertId);
  }
  
  // Verify password
  static async verifyPassword(email, password) {
    const user = await this.getByEmail(email);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return null;
    
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}

module.exports = User;