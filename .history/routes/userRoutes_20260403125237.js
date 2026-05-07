const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// ================= PUBLIC ROUTES =================
// Signup - Register new user
router.post('/signup', userController.signup);

// Login - Authenticate user
router.post('/login', userController.login);

// Logout - Destroy session
router.post('/logout', userController.logout);

// ================= PROTECTED ROUTES (Require Authentication) =================
// Get current user info
router.get('/me', userController.isAuthenticated, userController.getCurrentUser);

// Update profile
router.put('/profile', userController.isAuthenticated, userController.updateProfile);

// Change password
router.post('/change-password', userController.isAuthenticated, userController.changePassword);

// ================= ADMIN ONLY ROUTES =================
// Get all users
router.get('/admin/users', userController.isAuthenticated, userController.isAdmin, userController.getAllUsers);

// Update user status
router.patch('/admin/users/:id/status', userController.isAuthenticated, userController.isAdmin, userController.updateUserStatus);

// Delete user
router.delete('/admin/users/:id', userController.isAuthenticated, userController.isAdmin, userController.deleteUser);

module.exports = router;