const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Public routes
router.post('/signup', userController.signup);
router.post('/login', userController.login);

// Protected routes (require authentication)
router.get('/me', userController.protect, userController.getCurrentUser);

module.exports = router;