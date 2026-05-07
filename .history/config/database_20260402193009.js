const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tech_placement',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// Test connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

// Create tables if they don't exist
const initializeDatabase = async () => {
  const queries = [
    `CREATE TABLE IF NOT EXISTS courses (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      subtitle VARCHAR(255),
      description TEXT,
      category VARCHAR(100),
      duration VARCHAR(50),
      students_enrolled INT DEFAULT 0,
      price VARCHAR(50),
      rating DECIMAL(3, 2) DEFAULT 0,
      featured TINYINT(1) DEFAULT 0,
      trending TINYINT(1) DEFAULT 0,
      tag VARCHAR(100),
      tag_class VARCHAR(50),
      color VARCHAR(20),
      highlights JSON,
      image LONGBLOB,
      image_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    
    `CREATE TABLE IF NOT EXISTS blogs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      excerpt TEXT,
      content LONGTEXT,
      category VARCHAR(100),
      read_time VARCHAR(50),
      date DATE,
      author_name VARCHAR(100),
      author_role VARCHAR(100),
      author_avatar LONGBLOB,
      author_avatar_url VARCHAR(500),
      tags JSON,
      likes INT DEFAULT 0,
      comments_count INT DEFAULT 0,
      views INT DEFAULT 0,
      featured TINYINT(1) DEFAULT 0,
      trending TINYINT(1) DEFAULT 0,
      image LONGBLOB,
      image_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    
    `CREATE TABLE IF NOT EXISTS comments (
      id INT PRIMARY KEY AUTO_INCREMENT,
      blog_id INT NOT NULL,
      author_name VARCHAR(100),
      author_email VARCHAR(255),
      content TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (blog_id) REFERENCES blogs(id) ON DELETE CASCADE
    )`,
    
    `CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255),
      role ENUM('admin', 'user', 'editor') DEFAULT 'user',
      avatar_url TEXT,
      is_active TINYINT(1) DEFAULT 1,
      email_verified TINYINT(1) DEFAULT 0,
      last_login DATETIME,
      reset_token VARCHAR(255),
      reset_token_expires DATETIME,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    
    // ENQUIRIES TABLE - ADD THIS
    `CREATE TABLE IF NOT EXISTS enquiries (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(20),
      course_interest VARCHAR(255),
      message TEXT,
      status ENUM('pending', 'in-review', 'responded', 'closed') DEFAULT 'pending',
      priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
      source VARCHAR(50) DEFAULT 'website',
      assigned_to VARCHAR(255),
      notes TEXT,
      follow_up_date DATE,
      responded_at DATETIME,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email (email),
      INDEX idx_status (status),
      INDEX idx_priority (priority),
      INDEX idx_created_at (created_at),
      INDEX idx_course_interest (course_interest)
    )`,
    
    // Optional: Enquiry logs table for tracking changes
    `CREATE TABLE IF NOT EXISTS enquiry_logs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      enquiry_id INT NOT NULL,
      action VARCHAR(100) NOT NULL,
      old_value TEXT,
      new_value TEXT,
      changed_by VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
      INDEX idx_enquiry_id (enquiry_id)
    )`,
    
    // Indexes for better performance
    `CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category)`,
    `CREATE INDEX IF NOT EXISTS idx_courses_featured ON courses(featured)`,
    `CREATE INDEX IF NOT EXISTS idx_blogs_category ON blogs(category)`,
    `CREATE INDEX IF NOT EXISTS idx_blogs_featured ON blogs(featured)`,
    `CREATE INDEX IF NOT EXISTS idx_blogs_trending ON blogs(trending)`,
    `CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status)`,
    `CREATE INDEX IF NOT EXISTS idx_enquiries_priority ON enquiries(priority)`,
    `CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at)`
  ];
  
  for (const query of queries) {
    try {
      await pool.execute(query);
    } catch (error) {
      // Skip "Duplicate key name" errors for indexes
      if (!error.message.includes('Duplicate key name')) {
        console.error('Error executing query:', error.message);
      }
    }
  }
  
  console.log('✅ Database tables initialized successfully');
};

module.exports = { pool, testConnection, initializeDatabase };