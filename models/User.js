const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // Get user by email
  static async getByEmail(email) {
    console.log('📧 User.getByEmail called with:', email);
    
    const [rows] = await pool.execute(
      `SELECT id, name, email, password, role, is_active, created_at 
       FROM users WHERE email = ?`,
      [email]
    );
    
    console.log('Query result:', rows.length > 0 ? 'User found' : 'User not found');
    if (rows.length > 0) {
      console.log('User data:', { 
        id: rows[0].id, 
        email: rows[0].email, 
        role: rows[0].role,
        password_hash_preview: rows[0].password ? rows[0].password.substring(0, 20) + '...' : 'null',
        password_length: rows[0].password ? rows[0].password.length : 0
      });
    }
    
    return rows[0] || null;
  }
  
  // Get user by ID
  static async getById(id) {
    console.log('🔍 User.getById called with ID:', id);
    
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, is_active, created_at 
       FROM users WHERE id = ?`,
      [id]
    );
    
    return rows[0] || null;
  }
  
  // Create new user
  static async create(userData) {
    console.log('👤 Creating new user:', userData.email);
    
    const { name, email, password, role = 'user' } = userData;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    console.log('Generated hash for new user:', hashedPassword);
    
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, role, created_at, updated_at) 
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [name, email, hashedPassword, role]
    );
    
    console.log('User created with ID:', result.insertId);
    
    return this.getById(result.insertId);
  }
  
  // Verify password
  static async verifyPassword(email, password) {
    console.log('\n🔐 Verifying password for:', email);
    console.log('Input password:', password);
    
    const user = await this.getByEmail(email);
    if (!user) {
      console.log('❌ User not found:', email);
      return null;
    }
    
    console.log('Stored password hash:', user.password);
    console.log('Stored password hash length:', user.password?.length);
    
    // Check if password is stored in plain text (not hashed)
    const isPlainText = user.password && !user.password.startsWith('$2');
    if (isPlainText) {
      console.log('⚠️ Password stored in plain text! Comparing directly...');
      if (user.password === password) {
        console.log('✅ Plain text password matched!');
        // Convert to hash for future
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id]);
        console.log('✅ Password converted to hash');
        const { password: _, ...userWithoutPassword } = user;
        return userWithoutPassword;
      } else {
        console.log('❌ Plain text password mismatch');
        return null;
      }
    }
    
    console.log('Comparing hashed password...');
    const isValid = await bcrypt.compare(password, user.password);
    
    console.log('Password comparison result:', isValid);
    
    if (!isValid) return null;
    
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}

module.exports = User;