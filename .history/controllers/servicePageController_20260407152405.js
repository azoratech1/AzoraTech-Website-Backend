// controllers/servicePageController.js
const ServicePage = require('../models/ServicePage');
const { validationResult } = require('express-validator');

// Get all service pages (admin)
// exports.getAllServicePages = async (req, res) => {
//     try {
//         const { is_published, search, limit } = req.query;
//         const pages = await ServicePage.getAll({ is_published, search, limit });
        
//         res.json({
//             success: true,
//             data: pages
//         });
//     } catch (error) {
//         console.error('Error fetching service pages:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching service pages',
//             error: error.message
//         });
//     }
// };
exports.getAllServicePages = async (req, res) => {
     console.log('Raw query:', req.query);             // what's coming in
  console.log('is_published raw:', req.query.is_published);
  console.log('Converted:', Number(req.query.is_published)); // NaN?
    try {
        const { is_published, search, limit } = req.query;

        const { is_published, search, limit } = req.query;
    console.log('is_published value:', is_published);
    console.log('is undefined?', is_published === undefined);

    const filters = {
      // ✅ THE FIX — only pass if it actually exists
      is_published: is_published !== undefined && is_published !== ''
        ? Number(is_published)
        : undefined,
      search,
      limit
    };

        const pages = await ServicePage.getAll(filters);

        res.json({
            success: true,
            data: pages
        });
    } catch (error) {
        console.error('Error fetching service pages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching service pages',
            error: error.message
        });
    }
};
// Get single service page by slug (public)
exports.getServicePageBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const page = await ServicePage.getBySlug(slug);
        
        if (!page) {
            return res.status(404).json({
                success: false,
                message: 'Service page not found'
            });
        }
        
        if (!page.is_published) {
            return res.status(404).json({
                success: false,
                message: 'Page not available'
            });
        }
        
        res.json({
            success: true,
            data: page
        });
    } catch (error) {
        console.error('Error fetching service page:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching service page',
            error: error.message
        });
    }
};

// Get service page by ID (admin)
exports.getServicePageById = async (req, res) => {
    try {
        const page = await ServicePage.getById(req.params.id);
        
        if (!page) {
            return res.status(404).json({
                success: false,
                message: 'Service page not found'
            });
        }
        
        res.json({
            success: true,
            data: page
        });
    } catch (error) {
        console.error('Error fetching service page:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching service page',
            error: error.message
        });
    }
};

// Create service page
exports.createServicePage = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const page = await ServicePage.create(req.body);
        
        res.status(201).json({
            success: true,
            message: 'Service page created successfully',
            data: page
        });
    } catch (error) {
        console.error('Error creating service page:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating service page',
            error: error.message
        });
    }
};

// Update service page
exports.updateServicePage = async (req, res) => {
    try {
        const existingPage = await ServicePage.getById(req.params.id);
        
        if (!existingPage) {
            return res.status(404).json({
                success: false,
                message: 'Service page not found'
            });
        }
        
        // Save revision before update
        if (req.body.save_revision) {
            await ServicePage.saveRevision(
                req.params.id,
                existingPage,
                req.body.revision_note || 'Auto-saved revision',
                req.user?.email || 'admin'
            );
        }
        
        const updatedPage = await ServicePage.update(req.params.id, req.body);
        
        res.json({
            success: true,
            message: 'Service page updated successfully',
            data: updatedPage
        });
    } catch (error) {
        console.error('Error updating service page:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating service page',
            error: error.message
        });
    }
};

// Delete service page
exports.deleteServicePage = async (req, res) => {
    try {
        const existingPage = await ServicePage.getById(req.params.id);
        
        if (!existingPage) {
            return res.status(404).json({
                success: false,
                message: 'Service page not found'
            });
        }
        
        const deleted = await ServicePage.delete(req.params.id);
        
        if (deleted) {
            res.json({
                success: true,
                message: 'Service page deleted successfully'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Error deleting service page'
            });
        }
    } catch (error) {
        console.error('Error deleting service page:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting service page',
            error: error.message
        });
    }
};

// Get all slugs for sitemap
exports.getAllSlugs = async (req, res) => {
    try {
        const slugs = await ServicePage.getAllSlugs();
        res.json({
            success: true,
            data: slugs
        });
    } catch (error) {
        console.error('Error fetching slugs:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching slugs',
            error: error.message
        });
    }
};

// Get service page statistics
exports.getServicePageStats = async (req, res) => {
    try {
        const stats = await ServicePage.getStats();
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

// Get revisions
exports.getRevisions = async (req, res) => {
    try {
        const revisions = await ServicePage.getRevisions(req.params.id);
        res.json({
            success: true,
            data: revisions
        });
    } catch (error) {
        console.error('Error fetching revisions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching revisions',
            error: error.message
        });
    }
};