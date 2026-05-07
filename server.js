const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { testConnection, initializeDatabase, createDefaultAdmin, insertSampleServices, insertSampleNavbarData, initializeAllData } = require('./config/database');

dotenv.config();

const app = express();

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for health check endpoint
    return req.path === '/health';
  }
});

// Apply rate limiting to API routes
app.use('/api/', limiter);

// CORS configuration - Allow multiple origins
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  process.env.CORS_ORIGIN
].filter(Boolean);

// app.use(cors({
//   origin: function (origin, callback) {
//     // Allow requests with no origin (like mobile apps, curl, etc.)
//     if (!origin) return callback(null, true);
    
//     if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
//       callback(null, true);
//     } else {
//       console.log('Blocked origin:', origin);
//       callback(new Error('Not allowed by CORS'));
//     }
//   },
//   credentials: true, // Allow credentials (optional for JWT)
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
// }));

// Handle preflight requests
// app.use(cors({
//   origin: '*',  // Allow all origins
//   credentials: false, // IMPORTANT: must be false when using '*'
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
// }));
const corsOptions = {
  origin: true, // better than '*'
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false // Disable CSP for development
}));

// Static folder for uploads
app.use('/uploads', express.static('uploads'));

// Request logging middleware (without session ID)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/blogs', require('./routes/blogRoutes'));
app.use('/api/enquiries', require('./routes/enquiryRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/navbar', require('./routes/navbarRoutes'));
app.use('/api/service-pages', require('./routes/servicePageRoutes')); // Added service pages routes
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: '🚀 API is running...',
    version: '3.0.0',
    endpoints: {
      courses: '/api/courses',
      blogs: '/api/blogs',
      users: '/api/users',
      enquiries: '/api/enquiries',
      services: '/api/services',
      navbar: '/api/navbar',
      servicePages: '/api/service-pages' // Added service pages endpoint
    },
    auth: {
      signup: '/api/users/signup',
      login: '/api/users/login',
      profile: '/api/users/me'
    }
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  // Handle specific error types
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request entity too large'
    });
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
  
  // Handle CORS errors
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS error: Origin not allowed'
    });
  }
  
  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    
    // Initialize all database tables and sample data
    await initializeAllData(); // This now includes navbar and service pages data initialization
    
    app.listen(PORT, () => {
      console.log('\n🔥 ========================================');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API URL: http://localhost:${PORT}`);
      console.log(`🔗 Frontend URL: http://localhost:5173`);
      console.log('========================================\n');
      
      console.log('✅ Routes loaded:');
      console.log(`   📚 Courses: /api/courses`);
      console.log(`   📝 Blogs: /api/blogs`);
      console.log(`   👥 Users: /api/users`);
      console.log(`   📧 Enquiries: /api/enquiries`);
      console.log(`   🛠️  Services: /api/services`);
      console.log(`   🧭 Navbar: /api/navbar`);
      console.log(`   📄 Service Pages: /api/service-pages`); // Added service pages route
      console.log('\n🔐 Authentication (JWT):');
      console.log(`   - POST /api/users/signup - Register`);
      console.log(`   - POST /api/users/login - Login`);
      console.log(`   - GET /api/users/me - Get Current User (Bearer Token required)`);
      console.log('\n👑 Default Admin Account:');
      console.log(`   Email: admin@example.com`);
      console.log(`   Password: admin123`);
      console.log('\n📊 Service Categories:');
      console.log(`   - Custom Software Development`);
      console.log(`   - Invoice Management System`);
      console.log(`   - HRMS Solution`);
      console.log(`   - Custom Website Development`);
      console.log(`   - Fleet & Freight Management`);
      console.log(`   - E-commerce Development`);
      console.log(`   - Digital Marketing Services`);
      console.log(`   - On/Off Page SEO`);
      console.log('\n🧭 Navbar Structure:');
      console.log(`   - Dynamic multi-level navigation`);
      console.log(`   - Unlimited nested dropdowns`);
      console.log(`   - Database-driven menu items`);
      console.log(`   - Real-time updates via API`);
      console.log('\n📄 Service Pages Builder:');
      console.log(`   - Dynamic service pages with custom sections`);
      console.log(`   - 10+ customizable sections (Hero, About, Services, Process, Pricing, FAQ, CTA, etc.)`);
      console.log(`   - SEO optimized with meta tags`);
      console.log(`   - Version control with revisions`);
      console.log(`   - Sample page: /api/service-pages/custom-software-development`);
      console.log('\n🌐 CORS Enabled Origins:');
      allowedOrigins.forEach(origin => console.log(`   - ${origin}`));
      console.log('\n========================================\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  process.exit(0);
});

startServer();