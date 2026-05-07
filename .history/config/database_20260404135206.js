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
    { table: 'enquiries', column: 'created_at', name: 'idx_enquiries_created_at' }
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
            '{"step":1,"title":"Requirement Analysis","description":"Gather and analyze business requirements"}',
            '{"step":2,"title":"Design","description":"Create system architecture and UI/UX designs"}',
            '{"step":3,"title":"Development","description":"Agile development with regular sprints"}',
            '{"step":4,"title":"Testing","description":"Comprehensive quality assurance"}',
            '{"step":5,"title":"Deployment","description":"Production deployment and migration"}'
          ]),
          JSON.stringify([
            '{"question":"How long does development take?","answer":"Typically 4-12 weeks depending on complexity"}',
            '{"question":"Do you provide support?","answer":"Yes, we offer ongoing maintenance and support"}',
            '{"question":"Can you integrate with existing systems?","answer":"Yes, we can integrate with your current infrastructure"}'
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
            '{"step":1,"title":"Setup","description":"Install and configure the system"}',
            '{"step":2,"title":"Configuration","description":"Customize invoice templates and settings"}',
            '{"step":3,"title":"Training","description":"Train your team on system usage"}'
          ]),
          JSON.stringify([
            '{"question":"Can it generate recurring invoices?","answer":"Yes, automated recurring billing is supported"}',
            '{"question":"Is there a mobile app?","answer":"Responsive design works on all devices"}'
          ]),
          1, 1, 2, 'Invoice Management System', 'Complete invoice management solution for businesses'
        ],
        [
          'HRMS Solution',
          'hrms-solution',
          'hrms',
          'Complete human resource management system for attendance, payroll, recruitment, and employee management.',
          'Manage your workforce efficiently with comprehensive HRMS.',
          'fas fa-users',
          'text-info',
          '$2,499',
          '4-8 weeks',
          JSON.stringify(['Employee Database', 'Attendance Tracking', 'Payroll Management', 'Leave Management', 'Recruitment Module', 'Performance Reviews']),
          JSON.stringify(['React', 'Node.js', 'MongoDB', 'Express']),
          JSON.stringify(['Full Source Code', 'Deployment Guide', 'Training Videos']),
          JSON.stringify([
            '{"step":1,"title":"Analysis","description":"Understand your HR processes"}',
            '{"step":2,"title":"Customization","description":"Tailor the system to your needs"}',
            '{"step":3,"title":"Integration","description":"Connect with existing systems"}',
            '{"step":4,"title":"Go Live","description":"Launch and train HR team"}'
          ]),
          JSON.stringify([
            '{"question":"Is it cloud-based?","answer":"Both cloud and on-premise options available"}',
            '{"question":"Can it handle payroll?","answer":"Yes, complete payroll management included"}'
          ]),
          1, 1, 3, 'HRMS Solution', 'Complete human resource management system'
        ],
        [
          'Custom Website Development',
          'custom-website-development',
          'custom_website',
          'Professional, responsive, and SEO-friendly websites built with modern technologies.',
          'Get a stunning website that represents your brand perfectly.',
          'fas fa-globe',
          'text-warning',
          '$1,499',
          '3-6 weeks',
          JSON.stringify(['Responsive Design', 'CMS Integration', 'SEO Optimized', 'Fast Loading', 'Secure Architecture', 'Analytics Integration']),
          JSON.stringify(['HTML5', 'CSS3', 'JavaScript', 'React', 'WordPress']),
          JSON.stringify(['Complete Website', 'CMS Access', 'Training', '1 Year Hosting']),
          JSON.stringify([
            '{"step":1,"title":"Design","description":"Create wireframes and mockups"}',
            '{"step":2,"title":"Development","description":"Build the website"}',
            '{"step":3,"title":"Testing","description":"Cross-browser and device testing"}',
            '{"step":4,"title":"Launch","description":"Deploy to production"}'
          ]),
          JSON.stringify([
            '{"question":"Is the website mobile-friendly?","answer":"Yes, fully responsive design"}',
            '{"question":"Can I update content myself?","answer":"Yes, with our easy-to-use CMS"}'
          ]),
          1, 1, 4, 'Custom Website Development', 'Professional website development services'
        ],
        [
          'Fleet & Freight Management',
          'fleet-freight-management',
          'ffm',
          'Comprehensive fleet and freight management solutions to optimize logistics operations.',
          'Optimize your logistics with advanced fleet management.',
          'fas fa-truck',
          'text-danger',
          'Contact for pricing',
          '6-10 weeks',
          JSON.stringify(['Fleet Tracking', 'Route Optimization', 'Fuel Management', 'Driver Management', 'Maintenance Scheduling', 'Real-time Analytics']),
          JSON.stringify(['GPS Integration', 'IoT Devices', 'Cloud Platform']),
          JSON.stringify(['Fleet Dashboard', 'Mobile App', 'Analytics Reports']),
          JSON.stringify([
            '{"step":1,"title":"Assessment","description":"Evaluate fleet requirements"}',
            '{"step":2,"title":"Hardware Setup","description":"Install GPS and IoT devices"}',
            '{"step":3,"title":"Software Integration","description":"Configure the management platform"}',
            '{"step":4,"title":"Training","description":"Train fleet managers and drivers"}'
          ]),
          JSON.stringify([
            '{"question":"Real-time tracking available?","answer":"Yes, live GPS tracking included"}',
            '{"question":"Can it integrate with existing ERP?","answer":"Yes, API integration available"}'
          ]),
          0, 1, 5, 'Fleet & Freight Management', 'Advanced fleet management solutions'
        ],
        [
          'E-commerce Development',
          'ecommerce-development',
          'ecom',
          'Full-featured e-commerce platforms with payment integration, inventory management, and more.',
          'Launch your online store with powerful e-commerce solutions.',
          'fas fa-shopping-cart',
          'text-primary',
          '$2,999',
          '6-10 weeks',
          JSON.stringify(['Product Management', 'Payment Gateway', 'Shopping Cart', 'Order Management', 'Inventory Tracking', 'Customer Reviews']),
          JSON.stringify(['WooCommerce', 'Shopify', 'Magento', 'Custom PHP']),
          JSON.stringify(['Online Store', 'Admin Panel', 'Payment Integration', 'SSL Certificate']),
          JSON.stringify([
            '{"step":1,"title":"Planning","description":"Define products and requirements"}',
            '{"step":2,"title":"Design","description":"Create store design"}',
            '{"step":3,"title":"Development","description":"Build the e-commerce platform"}',
            '{"step":4,"title":"Payment Integration","description":"Integrate payment gateways"}',
            '{"step":5,"title":"Launch","description":"Go live with your store"}'
          ]),
          JSON.stringify([
            '{"question":"Which payment gateways are supported?","answer":"Stripe, PayPal, Razorpay, and more"}',
            '{"question":"Is inventory management included?","answer":"Yes, complete inventory tracking"}'
          ]),
          1, 1, 6, 'E-commerce Development', 'Complete e-commerce solutions for online stores'
        ],
        [
          'Digital Marketing Services',
          'digital-marketing-services',
          'digital_marketing',
          'Comprehensive digital marketing strategies to grow your online presence and drive conversions.',
          'Grow your business with data-driven digital marketing.',
          'fas fa-chart-line',
          'text-success',
          '$999/month',
          'Ongoing',
          JSON.stringify(['Social Media Marketing', 'Content Marketing', 'Email Marketing', 'PPC Campaigns', 'Analytics & Reporting', 'Conversion Optimization']),
          JSON.stringify(['Google Ads', 'Facebook Ads', 'SEO Tools', 'Analytics']),
          JSON.stringify(['Monthly Reports', 'Campaign Analytics', 'Strategy Documents']),
          JSON.stringify([
            '{"step":1,"title":"Audit","description":"Analyze current marketing efforts"}',
            '{"step":2,"title":"Strategy","description":"Develop marketing strategy"}',
            '{"step":3,"title":"Execution","description":"Run marketing campaigns"}',
            '{"step":4,"title":"Optimization","description":"Monitor and optimize performance"}'
          ]),
          JSON.stringify([
            '{"question":"How long before seeing results?","answer":"Initial results in 2-3 months"}',
            '{"question":"Can I cancel anytime?","answer":"Yes, month-to-month commitment"}'
          ]),
          1, 1, 7, 'Digital Marketing Services', 'Grow your business with digital marketing'
        ],
        [
          'On/Off Page SEO',
          'on-off-page-seo',
          'on_off_page_seo',
          'Complete SEO optimization including on-page and off-page strategies for better search rankings.',
          'Improve your search rankings with expert SEO services.',
          'fas fa-search',
          'text-info',
          '$799/month',
          'Ongoing',
          JSON.stringify(['Keyword Research', 'On-page Optimization', 'Link Building', 'Content Strategy', 'Technical SEO', 'Performance Tracking']),
          JSON.stringify(['Google Search Console', 'Ahrefs', 'SEMrush', 'Moz']),
          JSON.stringify(['SEO Audit Report', 'Keyword Strategy', 'Monthly Reports', 'Backlink Analysis']),
          JSON.stringify([
            '{"step":1,"title":"SEO Audit","description":"Comprehensive website analysis"}',
            '{"step":2,"title":"Keyword Research","description":"Find high-value keywords"}',
            '{"step":3,"title":"On-page Optimization","description":"Optimize content and meta tags"}',
            '{"step":4,"title":"Off-page SEO","description":"Build quality backlinks"}',
            '{"step":5,"title":"Monitoring","description":"Track rankings and traffic"}'
          ]),
          JSON.stringify([
            '{"question":"How long for SEO results?","answer":"Typically 3-6 months for significant results"}',
            '{"question":"Do you guarantee rankings?","answer":"We guarantee ethical white-hat SEO practices"}'
          ]),
          1, 1, 8, 'SEO Services', 'Improve your search engine rankings'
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

module.exports = { 
  pool, 
  testConnection, 
  initializeDatabase, 
  createDefaultAdmin,
  insertSampleServices,
  cleanupSessionsTable 
};