// controllers/navbarController.js
const Navbar = require('../models/Navbar');
const { validationResult } = require('express-validator');

// Get complete navbar data (public)
exports.getNavbar = async (req, res) => {
  try {
    const navbarData = await Navbar.getNavbar();
    
    res.status(200).json({
      success: true,
      data: navbarData
    });
  } catch (error) {
    console.error('Error fetching navbar:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching navigation data',
      error: error.message
    });
  }
};

// Get all nav items (admin)
exports.getAllNavItems = async (req, res) => {
  try {
    const items = await Navbar.getAllNavItems();
    
    res.status(200).json({
      success: true,
      data: items
    });
  } catch (error) {
    console.error('Error fetching nav items:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching navigation items',
      error: error.message
    });
  }
};

// Get single nav item
exports.getNavItemById = async (req, res) => {
  try {
    const item = await Navbar.getNavItemById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Navigation item not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Error fetching nav item:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching navigation item',
      error: error.message
    });
  }
};

// Create nav item
exports.createNavItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const item = await Navbar.createNavItem(req.body);
    
    res.status(201).json({
      success: true,
      message: 'Navigation item created successfully',
      data: item
    });
  } catch (error) {
    console.error('Error creating nav item:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating navigation item',
      error: error.message
    });
  }
};

// Update nav item
exports.updateNavItem = async (req, res) => {
  try {
    const existingItem = await Navbar.getNavItemById(req.params.id);
    
    if (!existingItem) {
      return res.status(404).json({
        success: false,
        message: 'Navigation item not found'
      });
    }
    
    const updatedItem = await Navbar.updateNavItem(req.params.id, req.body);
    
    res.status(200).json({
      success: true,
      message: 'Navigation item updated successfully',
      data: updatedItem
    });
  } catch (error) {
    console.error('Error updating nav item:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating navigation item',
      error: error.message
    });
  }
};

// Delete nav item
exports.deleteNavItem = async (req, res) => {
  try {
    const existingItem = await Navbar.getNavItemById(req.params.id);
    
    if (!existingItem) {
      return res.status(404).json({
        success: false,
        message: 'Navigation item not found'
      });
    }
    
    const deleted = await Navbar.deleteNavItem(req.params.id);
    
    if (deleted) {
      res.status(200).json({
        success: true,
        message: 'Navigation item deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error deleting navigation item'
      });
    }
  } catch (error) {
    console.error('Error deleting nav item:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting navigation item',
      error: error.message
    });
  }
};

// Update navbar configuration
exports.updateConfig = async (req, res) => {
  try {
    const { config_key, config_value } = req.body;
    
    if (!config_key || !config_value) {
      return res.status(400).json({
        success: false,
        message: 'config_key and config_value are required'
      });
    }
    
    await Navbar.updateConfig(config_key, config_value);
    
    res.status(200).json({
      success: true,
      message: 'Configuration updated successfully'
    });
  } catch (error) {
    console.error('Error updating config:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating configuration',
      error: error.message
    });
  }
};

// Get navbar statistics
exports.getNavbarStats = async (req, res) => {
  try {
    const stats = await Navbar.getStats();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error getting navbar stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
};