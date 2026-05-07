const express = require('express');
const router = express.Router();

const {
  getAllServices,
  getServiceById,
  getServiceBySlug,
  createService,
  updateService,
  deleteService,
  getServiceStats,
  getServicesByCategory,
  getServiceCategories,
  getPopularServices,
  updateServiceImage,
  removeServiceImage,
  updateOrderPositions,
  searchServices
} = require('../controllers/serviceController');

const { body } = require('express-validator');
const { uploadSingle } = require('../middleware/upload');

// ✅ Validation Rules
const serviceValidation = [
  body('name').notEmpty().withMessage('Service name is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('category').isIn([
    'custom_software', 
    'invoice_system', 
    'hrms', 
    'custom_website', 
    'ffm', 
    'ecom', 
    'digital_marketing', 
    'on_off_page_seo'
  ]).withMessage('Invalid category'),
  body('price').optional().isString(),
  body('duration').optional().isString(),
  body('order_position').optional().isInt().withMessage('Order position must be an integer')
];

// ✅ Routes

// GET all services
router.get('/', getAllServices);

// GET service stats
router.get('/stats', getServiceStats);

// GET all categories
router.get('/categories', getServiceCategories);

// GET popular services
router.get('/popular', getPopularServices);

// GET services by category
router.get('/category/:category', getServicesByCategory);

// SEARCH services
router.get('/search', searchServices);

// GET service by slug (must be before /:id route)
router.get('/slug/:slug', getServiceBySlug);

// GET single service by ID
router.get('/:id', getServiceById);

// CREATE service
router.post(
  '/',
  uploadSingle,
  serviceValidation,
  createService
);

// UPDATE service
router.put(
  '/:id',
  uploadSingle,
  serviceValidation,
  updateService
);

// UPDATE service image only
router.put(
  '/:id/image',
  uploadSingle,
  updateServiceImage
);

// DELETE service image
router.delete('/:id/image', removeServiceImage);

// BULK update order positions
router.put('/order/bulk', updateOrderPositions);

// DELETE service
router.delete('/:id', deleteService);

module.exports = router;