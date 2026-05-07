// routes/servicePageRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const {
    getAllServicePages,
    getServicePageBySlug,
    getServicePageById,
    createServicePage,
    updateServicePage,
    deleteServicePage,
    getAllSlugs,
    getServicePageStats,
    getRevisions
} = require('../controllers/servicePageController');

// Validation rules
const servicePageValidation = [
    body('slug').notEmpty().withMessage('Slug is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('hero_title').optional().isString(),
    body('about_title').optional().isString(),
    body('services_title').optional().isString(),
    body('process_title').optional().isString(),
    body('pricing_title').optional().isString(),
    body('faq_title').optional().isString(),
    body('cta_title').optional().isString()
];

// ================= IMPORTANT: Put static routes BEFORE dynamic routes =================

// PUBLIC STATIC ROUTES (must come before /:slug)
router.get('/stats', getServicePageStats);            // Get statistics
router.get('/slugs', getAllSlugs);                    // Get all slugs for dynamic routing

// PUBLIC DYNAMIC ROUTE (catches everything else - must come last)
router.get('/:slug', getServicePageBySlug);           // Get page by slug (public)

// ADMIN ROUTES (static paths)
router.get('/', getAllServicePages);                  // Get all pages
router.get('/admin/:id', getServicePageById);         // Get page by ID (admin)
router.get('/:id/revisions', getRevisions);           // Get page revisions
router.post('/', servicePageValidation, createServicePage);  // Create page
router.put('/:id', servicePageValidation, updateServicePage); // Update page
router.delete('/:id', deleteServicePage);             // Delete page

module.exports = router;