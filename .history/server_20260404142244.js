const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { testConnection, initializeDatabase, createDefaultAdmin, insertSampleServices } = require('./config/database');

dotenv.config();

const app = express();

// ✅ CORS — allow ALL origins (place this BEFORE everything else)
app.use(cors({
  origin: '*',
  credentials: false, // must be false when origin is '*'
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// ✅ Handle preflight for ALL routes explicitly
app.options('*', cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
});
app.use('/api/', limiter);

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// Static folder for uploads
app.use('/uploads', express.static('uploads'));

// Request logging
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

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Root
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
    },
    auth: {
      signup: '/api/users/signup',
      login: '/api/users/login',
      profile: '/api/users/me',
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request entity too large' });
  }
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'CORS error: Origin not allowed' });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token expired' });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await testConnection();
    await initializeDatabase();
    await insertSampleServices();
    await createDefaultAdmin();

    app.listen(PORT, () => {
      console.log('\n🔥 ========================================');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API URL: http://localhost:${PORT}`);
      console.log(`🌐 CORS: ALL origins allowed`);
      console.log('========================================\n');
      console.log('✅ Routes loaded:');
      console.log(`   📚 Courses:    /api/courses`);
      console.log(`   📝 Blogs:      /api/blogs`);
      console.log(`   👥 Users:      /api/users`);
      console.log(`   📧 Enquiries:  /api/enquiries`);
      console.log(`   🛠️  Services:   /api/services`);
      console.log('\n========================================\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => { console.error('Unhandled Rejection:', err); process.exit(1); });
process.on('uncaughtException',  (err) => { console.error('Uncaught Exception:', err);  process.exit(1); });
process.on('SIGTERM', () => { console.log('SIGTERM received, closing server...'); process.exit(0); });
process.on('SIGINT',  () => { console.log('SIGINT received, closing server...');  process.exit(0); });

startServer();