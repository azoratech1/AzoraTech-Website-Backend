const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (user) => {
  console.log('🔐 Generating token for user:', user.email);
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// Signup - Register new user
exports.signup = async (req, res) => {
  console.log('\n📝 SIGNUP REQUEST RECEIVED');
  console.log('Request body:', req.body);
  
  try {
    const { name, email, password, confirmPassword, role } = req.body;
    
    // Validation
    if (!name || !email || !password) {
      console.log('❌ Signup validation failed: Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }
    
    if (password !== confirmPassword) {
      console.log('❌ Signup validation failed: Passwords do not match');
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }
    
    if (password.length < 6) {
      console.log('❌ Signup validation failed: Password too short');
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }
    
    // Check if user exists
    console.log('🔍 Checking if user exists:', email);
    const existingUser = await User.getByEmail(email);
    if (existingUser) {
      console.log('❌ User already exists:', email);
      return res.status(409).json({
        success: false,
        message: 'User already exists'
      });
    }
    
    // Create user
    console.log('👤 Creating new user:', email);
    const newUser = await User.create({
      name,
      email,
      password,
      role: role || 'user'
    });
    
    console.log('✅ User created successfully:', newUser.id);
    
    // Generate token
    const token = generateToken(newUser);
    
    console.log('✅ Signup successful for:', email);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role
        },
        token
      }
    });
  } catch (error) {
    console.error('❌ Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register user',
      error: error.message
    });
  }
};

// Login - Authenticate user
exports.login = async (req, res) => {
  console.log('\n🔐 LOGIN REQUEST RECEIVED');
  console.log('Request body:', req.body);
  console.log('Headers:', req.headers);
  
  try {
    const { email, password } = req.body;
    
    console.log('Login attempt for email:', email);
    console.log('Password provided:', password ? 'Yes' : 'No');
    
    if (!email || !password) {
      console.log('❌ Login validation failed: Missing email or password');
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }
    
    // Verify credentials
    console.log('🔍 Verifying credentials...');
    const user = await User.verifyPassword(email, password);
    
    console.log('Verification result:', user ? 'Success' : 'Failed');
    if (user) {
      console.log('User found:', { id: user.id, email: user.email, role: user.role });
    }
    
    if (!user) {
      console.log('❌ Login failed: Invalid credentials for', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Check if user is active
    console.log('Checking if user is active:', user.is_active);
    if (!user.is_active) {
      console.log('❌ Login failed: Account deactivated for', email);
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }
    
    // Generate token
    console.log('🔐 Generating JWT token...');
    const token = generateToken(user);
    console.log('Token generated successfully');
    
    console.log('✅ Login successful for:', email);
    
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token
      }
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to login',
      error: error.message
    });
  }
};

// Get current user (protected)
exports.getCurrentUser = async (req, res) => {
  console.log('\n👤 GET CURRENT USER REQUEST');
  console.log('User from token:', req.user);
  
  try {
    const user = await User.getById(req.user.id);
    
    if (!user) {
      console.log('❌ User not found for ID:', req.user.id);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    console.log('✅ User found:', user.email);
    
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('❌ Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user'
    });
  }
};

// Authentication middleware
exports.protect = async (req, res, next) => {
  console.log('\n🛡️ AUTHENTICATION MIDDLEWARE');
  
  try {
    let token;
    
    console.log('Authorization header:', req.headers.authorization);
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
      console.log('Token extracted:', token ? 'Yes' : 'No');
    }
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please login.'
      });
    }
    
    console.log('Verifying token...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Token decoded:', decoded);
    
    req.user = decoded;
    console.log('✅ Authentication successful for user:', decoded.email);
    next();
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

// Admin middleware
exports.admin = (req, res, next) => {
  console.log('\n👑 ADMIN MIDDLEWARE');
  console.log('User role:', req.user?.role);
  
  if (req.user && req.user.role === 'admin') {
    console.log('✅ Admin access granted');
    next();
  } else {
    console.log('❌ Admin access denied');
    res.status(403).json({
      success: false,
      message: 'Access denied. Admin only.'
    });
  }
};