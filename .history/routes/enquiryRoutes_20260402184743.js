const express = require('express');
const router = express.Router();
const enquiryController = require('../controllers/enquiryController');

// ==================== PUBLIC ROUTES ====================
// Submit new enquiry (no authentication required)
router.post('/submit', enquiryController.createEnquiry);

// ==================== PROTECTED ROUTES (Admin/Staff only) ====================
// Get all enquiries with filters
router.get('/', enquiryController.getAllEnquiries);

// Get enquiry statistics
router.get('/stats', enquiryController.getEnquiryStats);

// Get recent enquiries
router.get('/recent', enquiryController.getRecentEnquiries);

// Export enquiries to CSV
router.get('/export/csv', enquiryController.exportToCSV);

// Get single enquiry
router.get('/:id', enquiryController.getEnquiryById);

// Update enquiry
router.put('/:id', enquiryController.updateEnquiry);

// Delete enquiry
router.delete('/:id', enquiryController.deleteEnquiry);

// Update enquiry status
router.patch('/:id/status', enquiryController.updateStatus);

// Assign enquiry to team member
router.patch('/:id/assign', enquiryController.assignEnquiry);

// Set follow-up date
router.patch('/:id/followup', enquiryController.setFollowUp);

// Add notes to enquiry
router.post('/:id/notes', enquiryController.addNotes);

// Bulk operations
router.post('/bulk/update-status', enquiryController.bulkUpdateStatus);
router.post('/bulk/delete', enquiryController.bulkDelete);

module.exports = router;