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
      price DECIMAL(10, 2),
      rating DECIMAL(3, 2) DEFAULT 0,
      featured BOOLEAN DEFAULT FALSE,
      trending BOOLEAN DEFAULT FALSE,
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
      featured BOOLEAN DEFAULT FALSE,
      trending BOOLEAN DEFAULT FALSE,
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
      password VARCHAR(255),
      role ENUM('admin', 'user') DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    
    `CREATE INDEX idx_courses_category ON courses(category)`,
    `CREATE INDEX idx_courses_featured ON courses(featured)`,
    `CREATE INDEX idx_blogs_category ON blogs(category)`,
    `CREATE INDEX idx_blogs_featured ON blogs(featured)`,
    `CREATE INDEX idx_blogs_trending ON blogs(trending)`
  ];
  
  for (const query of queries) {
    try {
      await pool.execute(query);
    } catch (error) {
      console.error('Error creating table:', error.message);
    }
  }
  
  console.log('✅ Database tables initialized');
};

module.exports = { pool, testConnection, initializeDatabase };