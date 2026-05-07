const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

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
    
    `CREATE TABLE IF NOT EXISTS services (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255) UNIQUE NOT NULL,
      category ENUM(
        'custom_software', 
        'invoice_system', 
        'hrms', 
        'custom_website', 
        'ffm', 
        'ecom', 
        'digital_marketing', 
        'on_off_page_seo'
      ) NOT NULL,
      description TEXT,
      short_description VARCHAR(500),
      icon VARCHAR(100),
      icon_class VARCHAR(100),
      price VARCHAR(100),
      duration VARCHAR(100),
      features JSON,
      requirements JSON,
      deliverables JSON,
      process_steps JSON,
      faqs JSON,
      is_popular BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      order_position INT DEFAULT 0,
      meta_title VARCHAR(255),
      meta_description TEXT,
      image LONGBLOB,
      image_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_category (category),
      INDEX idx_slug (slug),
      INDEX idx_is_active (is_active),
      INDEX idx_is_popular (is_popular),
      INDEX idx_order_position (order_position)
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
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin', 'user', 'editor') DEFAULT 'user',
      is_active TINYINT(1) DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email (email),
      INDEX idx_role (role)
    )`,
    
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
    
    // ====================================================
    // NAVBAR TABLES
    // ====================================================
    
    `CREATE TABLE IF NOT EXISTS nav_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      parent_id INT NULL,
      label VARCHAR(100) NOT NULL,
      href VARCHAR(500) NULL,
      type ENUM('link', 'dropdown', 'button') DEFAULT 'link',
      icon VARCHAR(50) NULL,
      class_name VARCHAR(200) NULL,
      position INT DEFAULT 0,
      is_active TINYINT(1) DEFAULT 1,
      is_visible TINYINT(1) DEFAULT 1,
      target ENUM('_self', '_blank', '_parent', '_top') DEFAULT '_self',
      permission_required VARCHAR(100) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_id) REFERENCES nav_items(id) ON DELETE CASCADE,
      INDEX idx_parent (parent_id),
      INDEX idx_position (position),
      INDEX idx_active (is_active),
      INDEX idx_type (type)
    )`,
    
    `CREATE TABLE IF NOT EXISTS nav_config (
      id INT PRIMARY KEY AUTO_INCREMENT,
      config_key VARCHAR(100) UNIQUE NOT NULL,
      config_value JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_config_key (config_key)
    )`
  ];
  
  // Execute table creation queries
  for (const query of queries) {
    try {
      await pool.execute(query);
    } catch (error) {
      console.error('Error creating table:', error.message);
    }
  }
  
  // Create indexes separately
  const indexes = [
    { table: 'courses', column: 'category', name: 'idx_courses_category' },
    { table: 'courses', column: 'featured', name: 'idx_courses_featured' },
    { table: 'services', column: 'category', name: 'idx_services_category' },
    { table: 'services', column: 'is_active', name: 'idx_services_is_active' },
    { table: 'services', column: 'is_popular', name: 'idx_services_is_popular' },
    { table: 'services', column: 'order_position', name: 'idx_services_order' },
    { table: 'blogs', column: 'category', name: 'idx_blogs_category' },
    { table: 'blogs', column: 'featured', name: 'idx_blogs_featured' },
    { table: 'blogs', column: 'trending', name: 'idx_blogs_trending' },
    { table: 'enquiries', column: 'status', name: 'idx_enquiries_status' },
    { table: 'enquiries', column: 'priority', name: 'idx_enquiries_priority' },
    { table: 'enquiries', column: 'created_at', name: 'idx_enquiries_created_at' },
    { table: 'nav_items', column: 'parent_id', name: 'idx_nav_parent' },
    { table: 'nav_items', column: 'position', name: 'idx_nav_position' },
    { table: 'nav_items', column: 'is_active', name: 'idx_nav_active' }
  ];
  
  for (const index of indexes) {
    try {
      await pool.execute(`CREATE INDEX IF NOT EXISTS ${index.name} ON ${index.table} (${index.column})`);
    } catch (error) {
      // For MySQL versions that don't support IF NOT EXISTS with CREATE INDEX
      if (!error.message.includes('Duplicate key name')) {
        try {
          // Alternative approach for older MySQL versions
          await pool.execute(`CREATE INDEX ${index.name} ON ${index.table} (${index.column})`);
        } catch (innerError) {
          if (!innerError.message.includes('Duplicate key name')) {
            console.log(`Note: Could not create index ${index.name} - ${innerError.message}`);
          }
        }
      }
    }
  }
  
  console.log('✅ Database tables initialized successfully');
};

// Create a default admin user if none exists
const createDefaultAdmin = async () => {
  try {
    // Check if admin exists
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM users WHERE role = "admin"');
    
    if (rows[0].count === 0) {
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      
      // Insert admin user
      await pool.execute(
        `INSERT INTO users (name, email, password, role, is_active, created_at, updated_at) 
         VALUES (?, ?, ?, 'admin', 1, NOW(), NOW())`,
        ['Admin User', 'admin@example.com', hashedPassword]
      );
      console.log('✅ Default admin user created: admin@example.com / admin123');
    } else {
      console.log('✅ Admin user already exists');
    }
  } catch (error) {
    console.error('Error creating default admin:', error.message);
  }
};

// Insert sample navbar data
const insertSampleNavbarData = async () => {
  try {
    // Check if nav_items has data
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM nav_items');
    
    if (rows[0].count === 0) {
      console.log('Inserting sample navbar data...');
      
      // Insert Level 1 items
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, position, is_active) VALUES
         (NULL, 'Courses', '/#courses', 'link', 1, 1),
         (NULL, 'Placements', '/#placements', 'link', 2, 1),
         (NULL, 'Mentors', '/#mentors', 'link', 3, 1),
         (NULL, 'Resources', NULL, 'dropdown', 4, 1),
         (NULL, 'About', '/#about', 'link', 5, 1),
         (NULL, 'Support', NULL, 'dropdown', 6, 1)`
      );
      
      // Get the IDs of inserted items
      const [resources] = await pool.execute('SELECT id FROM nav_items WHERE label = "Resources" AND parent_id IS NULL LIMIT 1');
      const [support] = await pool.execute('SELECT id FROM nav_items WHERE label = "Support" AND parent_id IS NULL LIMIT 1');
      
      const resourcesId = resources[0].id;
      const supportId = support[0].id;
      
      // Insert Level 2 items under Resources
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, position, is_active) VALUES
         (?, 'Blog', '/blog', 'link', 1, 1),
         (?, 'Success Stories', '/#testimonials', 'link', 2, 1),
         (?, 'Learning Materials', NULL, 'dropdown', 3, 1)`,
        [resourcesId, resourcesId, resourcesId]
      );
      
      // Get Learning Materials ID
      const [learningMaterials] = await pool.execute(
        'SELECT id FROM nav_items WHERE label = "Learning Materials" AND parent_id = ? LIMIT 1',
        [resourcesId]
      );
      const learningMaterialsId = learningMaterials[0].id;
      
      // Insert Level 3 items under Learning Materials
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, position, is_active) VALUES
         (?, 'E-books', '/resources/ebooks', 'link', 1, 1),
         (?, 'Video Tutorials', '/resources/videos', 'link', 2, 1),
         (?, 'Practice Tests', NULL, 'dropdown', 3, 1)`,
        [learningMaterialsId, learningMaterialsId, learningMaterialsId]
      );
      
      // Get Practice Tests ID
      const [practiceTests] = await pool.execute(
        'SELECT id FROM nav_items WHERE label = "Practice Tests" AND parent_id = ? LIMIT 1',
        [learningMaterialsId]
      );
      const practiceTestsId = practiceTests[0].id;
      
      // Insert Level 4 items under Practice Tests
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, position, is_active) VALUES
         (?, 'Mock Tests', '/tests/mock', 'link', 1, 1),
         (?, 'Previous Papers', '/tests/previous', 'link', 2, 1)`,
        [practiceTestsId, practiceTestsId]
      );
      
      // Insert Level 2 items under Support
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, position, is_active) VALUES
         (?, 'FAQ', '/faq', 'link', 1, 1),
         (?, 'Contact Us', '/contact', 'link', 2, 1),
         (?, 'Live Chat', '/chat', 'link', 3, 1)`,
        [supportId, supportId, supportId]
      );
      
      // Insert CTA Buttons (using parent_id = -1)
      await pool.execute(
        `INSERT INTO nav_items (parent_id, label, href, type, class_name, position, is_active) VALUES
         (-1, 'Enroll Now', '#courses', 'button', 'btn-accent', 1, 1),
         (-1, 'Login', '/admin/login', 'button', 'btn-login', 2, 1)`
      );
      
      console.log('✅ Sample navbar items inserted successfully');
    } else {
      console.log('✅ Navbar items already exist');
    }
    
    // Check and insert navbar configuration
    const [configRows] = await pool.execute('SELECT COUNT(*) as count FROM nav_config');
    
    if (configRows[0].count === 0) {
      await pool.execute(
        `INSERT INTO nav_config (config_key, config_value) VALUES
         ('logo', '{"text": "ABC", "highlight": "Tech", "icon": "GraduationCap", "href": "/"}'),
         ('mobile_config', '{"showIcons": true, "animationDelay": 0.06}')`
      );
      console.log('✅ Navbar configuration inserted successfully');
    } else {
      console.log('✅ Navbar configuration already exists');
    }
  } catch (error) {
    console.error('Error inserting sample navbar data:', error.message);
  }
};

// Insert sample services data
const insertSampleServices = async () => {
  try {
    // Check if services table has data
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM services');
    
    if (rows[0].count === 0) {
      const sampleServices = [
        [
          'Custom Software Development',
          'custom-software-development',
          'custom_software',
          'Tailored software solutions designed to meet your unique business requirements and streamline operations.',
          'Build scalable, secure, and efficient custom software for your business.',
          'fas fa-code',
          'text-primary',
          'Contact for pricing',
          '4-12 weeks',
          JSON.stringify(['Requirements Analysis', 'UI/UX Design', 'Agile Development', 'Quality Assurance', 'Deployment', 'Maintenance Support']),
          JSON.stringify(['Node.js', 'React', 'Python', 'Java', 'Cloud Computing']),
          JSON.stringify(['Source Code', 'Documentation', 'User Manual', 'Training Session']),
          JSON.stringify([
            {"step":1,"title":"Requirement Analysis","description":"Gather and analyze business requirements"},
            {"step":2,"title":"Design","description":"Create system architecture and UI/UX designs"},
            {"step":3,"title":"Development","description":"Agile development with regular sprints"},
            {"step":4,"title":"Testing","description":"Comprehensive quality assurance"},
            {"step":5,"title":"Deployment","description":"Production deployment and migration"}
          ]),
          JSON.stringify([
            {"question":"How long does development take?","answer":"Typically 4-12 weeks depending on complexity"},
            {"question":"Do you provide support?","answer":"Yes, we offer ongoing maintenance and support"},
            {"question":"Can you integrate with existing systems?","answer":"Yes, we can integrate with your current infrastructure"}
          ]),
          1, 1, 1, 'Custom Software Development Services', 'Professional custom software development for your business needs'
        ],
        [
          'Invoice Management System',
          'invoice-management-system',
          'invoice_system',
          'Automated invoicing system to manage billing, payments, and financial tracking efficiently.',
          'Streamline your billing process with smart invoice management.',
          'fas fa-file-invoice-dollar',
          'text-success',
          '$999',
          '2-4 weeks',
          JSON.stringify(['Automated Invoicing', 'Payment Tracking', 'Recurring Billing', 'Multi-currency Support', 'Financial Reports', 'Client Management']),
          JSON.stringify(['MySQL', 'PHP', 'Laravel', 'Bootstrap']),
          JSON.stringify(['Complete Source Code', 'Installation Guide', 'API Documentation']),
          JSON.stringify([
            {"step":1,"title":"Setup","description":"Install and configure the system"},
            {"step":2,"title":"Configuration","description":"Customize invoice templates and settings"},
            {"step":3,"title":"Training","description":"Train your team on system usage"}
          ]),
          JSON.stringify([
            {"question":"Can it generate recurring invoices?","answer":"Yes, automated recurring billing is supported"},
            {"question":"Is there a mobile app?","answer":"Responsive design works on all devices"}
          ]),
          1, 1, 2, 'Invoice Management System', 'Complete invoice management solution for businesses'
        ]
      ];
      
      for (const service of sampleServices) {
        await pool.execute(
          `INSERT INTO services (
            name, slug, category, description, short_description, 
            icon, icon_class, price, duration, features, requirements,
            deliverables, process_steps, faqs, is_popular, is_active,
            order_position, meta_title, meta_description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          service
        );
      }
      console.log('✅ Sample services data inserted successfully');
    } else {
      console.log('✅ Services data already exists');
    }
  } catch (error) {
    console.error('Error inserting sample services:', error.message);
  }
};

// Optional: Function to drop sessions table if it exists (cleanup)
const cleanupSessionsTable = async () => {
  try {
    await pool.execute('DROP TABLE IF EXISTS sessions');
    console.log('✅ Sessions table dropped (not needed for JWT auth)');
  } catch (error) {
    // Ignore if table doesn't exist
  }
};

// Initialize all database data
const initializeAllData = async () => {
  await initializeDatabase();
  await createDefaultAdmin();
  await insertSampleServices();
  await insertSampleNavbarData();
  console.log('✅ All database data initialized successfully');
};

module.exports = { 
  pool, 
  testConnection, 
  initializeDatabase, 
  createDefaultAdmin,
  insertSampleServices,
  insertSampleNavbarData,
  cleanupSessionsTable,
  initializeAllData
};