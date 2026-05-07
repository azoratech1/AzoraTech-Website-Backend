const Enquiry = require('../models/Enquiry');

// Get all enquiries
exports.getAllEnquiries = async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      priority: req.query.priority,
      source: req.query.source,
      course_interest: req.query.course_interest,
      assigned_to: req.query.assigned_to,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      search: req.query.search,
      limit: req.query.limit,
      offset: req.query.offset
    };
    
    const enquiries = await Enquiry.getAll(filters);
    const stats = await Enquiry.getStats();
    
    res.json({
      success: true,
      data: enquiries,
      stats: stats,
      pagination: {
        total: enquiries.length,
        limit: filters.limit || enquiries.length,
        offset: filters.offset || 0
      }
    });
  } catch (error) {
    console.error('Error fetching enquiries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enquiries',
      error: error.message
    });
  }
};

// Get single enquiry by ID
exports.getEnquiryById = async (req, res) => {
  try {
    const { id } = req.params;
    const enquiry = await Enquiry.getById(id);
    
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    res.json({
      success: true,
      data: enquiry
    });
  } catch (error) {
    console.error('Error fetching enquiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enquiry',
      error: error.message
    });
  }
};

// Create new enquiry (public)
exports.createEnquiry = async (req, res) => {
  try {
    const { name, email, phone, course_interest, message, source, priority } = req.body;
    
    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required'
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format'
      });
    }
    
    // Validate phone if provided
    if (phone) {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must be 10 digits'
        });
      }
    }
    
    const enquiry = await Enquiry.create({
      name,
      email,
      phone,
      course_interest,
      message,
      source: source || 'website',
      priority: priority || 'medium'
    });
    
    // Here you could send email notification to admin
    // await sendEmailNotification(enquiry);
    
    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully. We will contact you soon.',
      data: enquiry
    });
  } catch (error) {
    console.error('Error creating enquiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit enquiry',
      error: error.message
    });
  }
};

// Update enquiry
exports.updateEnquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // Check if enquiry exists
    const existingEnquiry = await Enquiry.getById(id);
    if (!existingEnquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    const enquiry = await Enquiry.update(id, updateData);
    
    if (!enquiry) {
      return res.status(400).json({
        success: false,
        message: 'No changes provided or update failed'
      });
    }
    
    res.json({
      success: true,
      message: 'Enquiry updated successfully',
      data: enquiry
    });
  } catch (error) {
    console.error('Error updating enquiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update enquiry',
      error: error.message
    });
  }
};

// Delete enquiry
exports.deleteEnquiry = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if enquiry exists
    const enquiry = await Enquiry.getById(id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    const deleted = await Enquiry.delete(id);
    
    if (!deleted) {
      return res.status(400).json({
        success: false,
        message: 'Failed to delete enquiry'
      });
    }
    
    res.json({
      success: true,
      message: 'Enquiry deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting enquiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete enquiry',
      error: error.message
    });
  }
};

// Update enquiry status
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }
    
    const validStatuses = ['pending', 'in-review', 'responded', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }
    
    const enquiry = await Enquiry.updateStatus(id, status, notes);
    
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    res.json({
      success: true,
      message: `Enquiry status updated to ${status}`,
      data: enquiry
    });
  } catch (error) {
    console.error('Error updating enquiry status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update status',
      error: error.message
    });
  }
};

// Assign enquiry to team member
exports.assignEnquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigned_to } = req.body;
    
    if (!assigned_to) {
      return res.status(400).json({
        success: false,
        message: 'Assigned to is required'
      });
    }
    
    const enquiry = await Enquiry.assignTo(id, assigned_to);
    
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    res.json({
      success: true,
      message: `Enquiry assigned to ${assigned_to}`,
      data: enquiry
    });
  } catch (error) {
    console.error('Error assigning enquiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign enquiry',
      error: error.message
    });
  }
};

// Set follow-up date
exports.setFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { follow_up_date } = req.body;
    
    if (!follow_up_date) {
      return res.status(400).json({
        success: false,
        message: 'Follow-up date is required'
      });
    }
    
    const enquiry = await Enquiry.setFollowUp(id, follow_up_date);
    
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Follow-up date set successfully',
      data: enquiry
    });
  } catch (error) {
    console.error('Error setting follow-up:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to set follow-up date',
      error: error.message
    });
  }
};

// Add notes to enquiry
exports.addNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    
    if (!notes) {
      return res.status(400).json({
        success: false,
        message: 'Notes are required'
      });
    }
    
    const enquiry = await Enquiry.addNotes(id, notes);
    
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Notes added successfully',
      data: enquiry
    });
  } catch (error) {
    console.error('Error adding notes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add notes',
      error: error.message
    });
  }
};

// Get enquiry statistics
exports.getEnquiryStats = async (req, res) => {
  try {
    const stats = await Enquiry.getStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching enquiry stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

// Get recent enquiries
exports.getRecentEnquiries = async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const enquiries = await Enquiry.getRecent(limit);
    
    res.json({
      success: true,
      data: enquiries
    });
  } catch (error) {
    console.error('Error fetching recent enquiries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent enquiries',
      error: error.message
    });
  }
};

// Bulk update status
exports.bulkUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Enquiry IDs array is required'
      });
    }
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }
    
    const updated = await Enquiry.bulkUpdateStatus(ids, status);
    
    res.json({
      success: true,
      message: `${updated} enquiries updated successfully`,
      data: { updated }
    });
  } catch (error) {
    console.error('Error bulk updating enquiries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update enquiries',
      error: error.message
    });
  }
};

// Bulk delete enquiries
exports.bulkDelete = async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Enquiry IDs array is required'
      });
    }
    
    const deleted = await Enquiry.bulkDelete(ids);
    
    res.json({
      success: true,
      message: `${deleted} enquiries deleted successfully`,
      data: { deleted }
    });
  } catch (error) {
    console.error('Error bulk deleting enquiries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete enquiries',
      error: error.message
    });
  }
};

// Export enquiries to CSV
exports.exportToCSV = async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      priority: req.query.priority,
      source: req.query.source,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      search: req.query.search
    };
    
    const { headers, rows } = await Enquiry.exportToCSV(filters);
    
    // Convert to CSV string
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=enquiries_${Date.now()}.csv`);
    res.send(csvContent);
  } catch (error) {
    console.error('Error exporting enquiries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export enquiries',
      error: error.message
    });
  }
};