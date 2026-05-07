const { pool } = require('../config/database');

// Convert boolean to integer for MySQL
const booleanToInt = (value) => {
  if (value === undefined || value === null) return 0;
  return value === true || value === 'true' || value === 1 || value === '1' ? 1 : 0;
};

class Enquiry {
  // Get all enquiries with filtering
  static async getAll(filters = {}) {
    let query = `SELECT id, name, email, phone, course_interest, message, 
                 status, priority, source, assigned_to, notes, 
                 follow_up_date, responded_at, created_at, updated_at 
                 FROM enquiries WHERE 1=1`;
    const values = [];
    
    if (filters.status && filters.status !== 'all') {
      query += ' AND status = ?';
      values.push(filters.status);
    }
    
    if (filters.priority && filters.priority !== 'all') {
      query += ' AND priority = ?';
      values.push(filters.priority);
    }
    
    if (filters.source && filters.source !== 'all') {
      query += ' AND source = ?';
      values.push(filters.source);
    }
    
    if (filters.course_interest) {
      query += ' AND course_interest = ?';
      values.push(filters.course_interest);
    }
    
    if (filters.assigned_to) {
      query += ' AND assigned_to = ?';
      values.push(filters.assigned_to);
    }
    
    if (filters.date_from) {
      query += ' AND DATE(created_at) >= ?';
      values.push(filters.date_from);
    }
    
    if (filters.date_to) {
      query += ' AND DATE(created_at) <= ?';
      values.push(filters.date_to);
    }
    
    if (filters.search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      values.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }
    
    // Fixed ORDER BY clause - proper string concatenation
    query += ' ORDER BY CASE status WHEN "pending" THEN 1 WHEN "in-review" THEN 2 WHEN "responded" THEN 3 WHEN "closed" THEN 4 END, created_at DESC';
    
    if (filters.limit && parseInt(filters.limit) > 0) {
      query += ' LIMIT ?';
      values.push(parseInt(filters.limit));
    }
    
    if (filters.offset && parseInt(filters.offset) > 0) {
      query += ' OFFSET ?';
      values.push(parseInt(filters.offset));
    }
    
    const [rows] = await pool.execute(query, values);
    return rows;
  }
  
  // Get single enquiry by ID
  static async getById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, phone, course_interest, message, 
              status, priority, source, assigned_to, notes, 
              follow_up_date, responded_at, created_at, updated_at 
       FROM enquiries WHERE id = ?`,
      [id]
    );
    
    if (rows.length === 0) return null;
    return rows[0];
  }
  
  // Create new enquiry
  static async create(enquiryData) {
    const {
      name,
      email,
      phone,
      course_interest,
      message,
      source = 'website',
      priority = 'medium',
      status = 'pending'
    } = enquiryData;
    
    const [result] = await pool.execute(
      `INSERT INTO enquiries (
        name, email, phone, course_interest, message, 
        source, priority, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        name,
        email,
        phone || null,
        course_interest || null,
        message || null,
        source,
        priority,
        status
      ]
    );
    
    return this.getById(result.insertId);
  }
  
  // Update enquiry
  static async update(id, enquiryData) {
    const updates = [];
    const values = [];
    
    const textFields = ['name', 'email', 'phone', 'course_interest', 'message', 
                        'notes', 'assigned_to', 'source'];
    
    for (const field of textFields) {
      if (enquiryData[field] !== undefined && enquiryData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(enquiryData[field]);
      }
    }
    
    // Handle status field
    if (enquiryData.status !== undefined && enquiryData.status !== null) {
      updates.push('status = ?');
      values.push(enquiryData.status);
      
      // If status is 'responded' or 'closed', set responded_at
      if (enquiryData.status === 'responded' || enquiryData.status === 'closed') {
        updates.push('responded_at = NOW()');
      }
    }
    
    // Handle priority field
    if (enquiryData.priority !== undefined && enquiryData.priority !== null) {
      updates.push('priority = ?');
      values.push(enquiryData.priority);
    }
    
    // Handle follow_up_date
    if (enquiryData.follow_up_date !== undefined) {
      updates.push('follow_up_date = ?');
      values.push(enquiryData.follow_up_date || null);
    }
    
    if (updates.length === 0) return null;
    
    updates.push('updated_at = NOW()');
    values.push(id);
    
    await pool.execute(
      `UPDATE enquiries SET ${updates.join(', ')} WHERE id = ?`,
      values
    );
    
    return this.getById(id);
  }
  
  // Delete enquiry
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM enquiries WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
  
  // Get enquiries by status
  static async getByStatus(status) {
    const [rows] = await pool.execute(
      'SELECT * FROM enquiries WHERE status = ? ORDER BY created_at DESC',
      [status]
    );
    return rows;
  }
  
  // Get enquiries by priority
  static async getByPriority(priority) {
    const [rows] = await pool.execute(
      'SELECT * FROM enquiries WHERE priority = ? ORDER BY created_at DESC',
      [priority]
    );
    return rows;
  }
  
  // Update enquiry status
  static async updateStatus(id, status, notes = null) {
    let query = 'UPDATE enquiries SET status = ?, updated_at = NOW()';
    const values = [status];
    
    if (status === 'responded' || status === 'closed') {
      query += ', responded_at = NOW()';
    }
    
    if (notes) {
      query += ', notes = ?';
      values.push(notes);
    }
    
    query += ' WHERE id = ?';
    values.push(id);
    
    const [result] = await pool.execute(query, values);
    
    if (result.affectedRows > 0) {
      return this.getById(id);
    }
    return null;
  }
  
  // Assign enquiry to team member
  static async assignTo(id, assignedTo) {
    const [result] = await pool.execute(
      'UPDATE enquiries SET assigned_to = ?, updated_at = NOW() WHERE id = ?',
      [assignedTo, id]
    );
    
    if (result.affectedRows > 0) {
      return this.getById(id);
    }
    return null;
  }
  
  // Set follow-up date
  static async setFollowUp(id, followUpDate) {
    const [result] = await pool.execute(
      'UPDATE enquiries SET follow_up_date = ?, updated_at = NOW() WHERE id = ?',
      [followUpDate, id]
    );
    
    if (result.affectedRows > 0) {
      return this.getById(id);
    }
    return null;
  }
  
  // Add notes to enquiry
  static async addNotes(id, notes) {
    const enquiry = await this.getById(id);
    if (!enquiry) return null;
    
    const currentNotes = enquiry.notes || '';
    const updatedNotes = currentNotes 
      ? `${currentNotes}\n\n[${new Date().toISOString()}] ${notes}`
      : `[${new Date().toISOString()}] ${notes}`;
    
    const [result] = await pool.execute(
      'UPDATE enquiries SET notes = ?, updated_at = NOW() WHERE id = ?',
      [updatedNotes, id]
    );
    
    if (result.affectedRows > 0) {
      return this.getById(id);
    }
    return null;
  }
  
  // Get enquiry statistics - FIXED VERSION
  static async getStats() {
    try {
      // Use backticks for column aliases with underscores
      const [total] = await pool.execute('SELECT COUNT(*) as total FROM enquiries');
      const [pending] = await pool.execute('SELECT COUNT(*) as pending FROM enquiries WHERE status = "pending"');
      const [inReview] = await pool.execute('SELECT COUNT(*) as `in_review` FROM enquiries WHERE status = "in-review"');
      const [responded] = await pool.execute('SELECT COUNT(*) as responded FROM enquiries WHERE status = "responded"');
      const [closed] = await pool.execute('SELECT COUNT(*) as closed FROM enquiries WHERE status = "closed"');
      
      const [highPriority] = await pool.execute('SELECT COUNT(*) as `high_priority` FROM enquiries WHERE priority = "high"');
      const [mediumPriority] = await pool.execute('SELECT COUNT(*) as `medium_priority` FROM enquiries WHERE priority = "medium"');
      const [lowPriority] = await pool.execute('SELECT COUNT(*) as `low_priority` FROM enquiries WHERE priority = "low"');
      
      const [today] = await pool.execute('SELECT COUNT(*) as today FROM enquiries WHERE DATE(created_at) = CURDATE()');
      
      const [thisWeek] = await pool.execute('SELECT COUNT(*) as `this_week` FROM enquiries WHERE YEARWEEK(created_at) = YEARWEEK(CURDATE())');
      
      const [thisMonth] = await pool.execute('SELECT COUNT(*) as `this_month` FROM enquiries WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())');
      
      // Get popular courses
      const [popularCourses] = await pool.execute(
        `SELECT course_interest, COUNT(*) as count 
         FROM enquiries 
         WHERE course_interest IS NOT NULL AND course_interest != ''
         GROUP BY course_interest 
         ORDER BY count DESC 
         LIMIT 5`
      );
      
      // Get enquiries by source
      const [bySource] = await pool.execute(
        `SELECT source, COUNT(*) as count 
         FROM enquiries 
         WHERE source IS NOT NULL AND source != ''
         GROUP BY source 
         ORDER BY count DESC`
      );
      
      return {
        total: total[0]?.total || 0,
        byStatus: {
          pending: pending[0]?.pending || 0,
          in_review: inReview[0]?.in_review || 0,
          responded: responded[0]?.responded || 0,
          closed: closed[0]?.closed || 0
        },
        byPriority: {
          high: highPriority[0]?.high_priority || 0,
          medium: mediumPriority[0]?.medium_priority || 0,
          low: lowPriority[0]?.low_priority || 0
        },
        byTime: {
          today: today[0]?.today || 0,
          this_week: thisWeek[0]?.this_week || 0,
          this_month: thisMonth[0]?.this_month || 0
        },
        popularCourses: popularCourses || [],
        bySource: bySource || []
      };
    } catch (error) {
      console.error('Error in getStats:', error);
      // Return default stats if query fails
      return {
        total: 0,
        byStatus: { pending: 0, in_review: 0, responded: 0, closed: 0 },
        byPriority: { high: 0, medium: 0, low: 0 },
        byTime: { today: 0, this_week: 0, this_month: 0 },
        popularCourses: [],
        bySource: []
      };
    }
  }
  
  // Get recent enquiries
  static async getRecent(limit = 10) {
    const [rows] = await pool.execute(
      'SELECT * FROM enquiries ORDER BY created_at DESC LIMIT ?',
      [parseInt(limit)]
    );
    return rows;
  }
  
  // Bulk update status
  static async bulkUpdateStatus(ids, status) {
    if (!ids || ids.length === 0) return 0;
    
    const placeholders = ids.map(() => '?').join(',');
    let query = `UPDATE enquiries SET status = ?, updated_at = NOW()`;
    const values = [status];
    
    if (status === 'responded' || status === 'closed') {
      query += ', responded_at = NOW()';
    }
    
    query += ` WHERE id IN (${placeholders})`;
    values.push(...ids);
    
    const [result] = await pool.execute(query, values);
    return result.affectedRows;
  }
  
  // Bulk delete enquiries
  static async bulkDelete(ids) {
    if (!ids || ids.length === 0) return 0;
    
    const placeholders = ids.map(() => '?').join(',');
    const [result] = await pool.execute(
      `DELETE FROM enquiries WHERE id IN (${placeholders})`,
      ids
    );
    return result.affectedRows;
  }
  
  // Export enquiries to CSV format
  static async exportToCSV(filters = {}) {
    const enquiries = await this.getAll(filters);
    
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Course Interest', 'Message', 
                     'Status', 'Priority', 'Source', 'Assigned To', 'Created At', 'Responded At'];
    
    const rows = enquiries.map(enq => [
      enq.id,
      enq.name,
      enq.email,
      enq.phone || '',
      enq.course_interest || '',
      enq.message || '',
      enq.status,
      enq.priority,
      enq.source,
      enq.assigned_to || '',
      enq.created_at,
      enq.responded_at || ''
    ]);
    
    return { headers, rows };
  }
}

module.exports = Enquiry;