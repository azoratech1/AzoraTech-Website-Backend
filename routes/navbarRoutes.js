// routes/navbarRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const {
  getNavbar,
  getAllNavItems,
  getNavItemById,
  createNavItem,
  updateNavItem,
  deleteNavItem,
  updateConfig,
  getNavbarStats
} = require('../controllers/navbarController');

// Validation rules
const navItemValidation = [
  body('label').notEmpty().withMessage('Label is required'),
  body('type').isIn(['link', 'dropdown', 'button']).withMessage('Invalid type'),
  body('href').optional().isString(),
  body('position').optional().isInt(),
  body('is_active').optional().isBoolean()
];

// Public routes
router.get('/', getNavbar);           // Get complete navbar data
router.get('/stats', getNavbarStats); // Get navbar statistics

// Admin routes
router.get('/items', getAllNavItems);           // Get all nav items
router.get('/items/:id', getNavItemById);       // Get single nav item
router.post('/items', navItemValidation, createNavItem);  // Create nav item
router.put('/items/:id', navItemValidation, updateNavItem); // Update nav item
router.delete('/items/:id', deleteNavItem);     // Delete nav item

// Configuration routes
router.put('/config', updateConfig);            // Update navbar config

module.exports = router;