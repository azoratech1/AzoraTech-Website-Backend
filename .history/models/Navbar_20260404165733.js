// models/Navbar.js
const { pool } = require('../config/database');

class Navbar {
  // Build tree structure from flat array
  static buildTree(items, parentId = null) {
    const tree = [];
    for (const item of items) {
      if (item.parent_id === parentId) {
        const children = this.buildTree(items, item.id);
        if (children.length > 0) {
          item.children = children;
        }
        tree.push(item);
      }
    }
    return tree.sort((a, b) => a.position - b.position);
  }

  // Get complete navbar data
  static async getNavbar() {
    try {
      // Get all active navigation items
      const [navItems] = await pool.execute(
        `SELECT id, parent_id, label, href, type, icon, class_name, 
                position, is_active, target, permission_required 
         FROM nav_items 
         WHERE is_active = TRUE 
         ORDER BY position`
      );

      // Get navbar configuration
      const [config] = await pool.execute(
        `SELECT config_key, config_value FROM nav_config`
      );

      // Parse configuration - FIXED: Don't parse if already an object
      const configObj = {};
      config.forEach(row => {
        try {
          // Check if config_value is already an object or needs parsing
          if (typeof row.config_value === 'object' && row.config_value !== null) {
            configObj[row.config_key] = row.config_value;
          } else if (typeof row.config_value === 'string') {
            // Try to parse as JSON, if it fails, use as is
            try {
              configObj[row.config_key] = JSON.parse(row.config_value);
            } catch (parseError) {
              // If it's not valid JSON, use the string value directly
              console.warn(`Failed to parse config_value for key ${row.config_key}:`, row.config_value);
              configObj[row.config_key] = row.config_value;
            }
          } else {
            configObj[row.config_key] = row.config_value;
          }
        } catch (error) {
          console.error(`Error processing config row for key ${row.config_key}:`, error);
          configObj[row.config_key] = {};
        }
      });

      // Build tree structure
      const mainNavItems = this.buildTree(navItems, null);
      const ctaButtons = this.buildTree(navItems, -1);

      return {
        logo: configObj.logo || { text: 'ABC', highlight: 'Tech', icon: 'GraduationCap', href: '/' },
        navItems: mainNavItems,
        ctaButtons: ctaButtons,
        mobileConfig: configObj.mobile_config || { showIcons: true, animationDelay: 0.06 }
      };
    } catch (error) {
      console.error('Error fetching navbar:', error);
      throw error;
    }
  }

  // Get all nav items (for admin panel)
  static async getAllNavItems() {
    const [rows] = await pool.execute(
      `SELECT * FROM nav_items ORDER BY parent_id, position`
    );
    return rows;
  }

  // Get single nav item by ID
  static async getNavItemById(id) {
    const [rows] = await pool.execute(
      'SELECT * FROM nav_items WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  // Create new nav item
  static async createNavItem(itemData) {
    const {
      parent_id, label, href, type, icon, class_name,
      position, is_active, target, permission_required
    } = itemData;

    const [result] = await pool.execute(
      `INSERT INTO nav_items 
       (parent_id, label, href, type, icon, class_name, 
        position, is_active, target, permission_required) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parent_id || null,
        label,
        href || null,
        type || 'link',
        icon || null,
        class_name || null,
        position || 0,
        is_active !== false ? 1 : 0,
        target || '_self',
        permission_required || null
      ]
    );

    return this.getNavItemById(result.insertId);
  }

  // Update nav item
  static async updateNavItem(id, itemData) {
    const updates = [];
    const values = [];

    const fields = ['parent_id', 'label', 'href', 'type', 'icon', 
                    'class_name', 'position', 'is_active', 'target', 
                    'permission_required'];

    for (const field of fields) {
      if (itemData[field] !== undefined && itemData[field] !== null) {
        updates.push(`${field} = ?`);
        values.push(itemData[field]);
      }
    }

    if (updates.length === 0) return this.getNavItemById(id);

    values.push(id);
    await pool.execute(
      `UPDATE nav_items SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return this.getNavItemById(id);
  }

  // Delete nav item (cascade will handle children)
  static async deleteNavItem(id) {
    const [result] = await pool.execute(
      'DELETE FROM nav_items WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  // Update navbar configuration
  static async updateConfig(configKey, configValue) {
    // Ensure configValue is stored as JSON string
    const valueToStore = typeof configValue === 'string' 
      ? configValue 
      : JSON.stringify(configValue);
    
    const [result] = await pool.execute(
      `INSERT INTO nav_config (config_key, config_value) 
       VALUES (?, ?) 
       ON DUPLICATE KEY UPDATE config_value = ?`,
      [configKey, valueToStore, valueToStore]
    );
    return result;
  }

  // Get navbar statistics
  static async getStats() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM nav_items');
    const [active] = await pool.execute('SELECT COUNT(*) as active FROM nav_items WHERE is_active = 1');
    const [dropdowns] = await pool.execute('SELECT COUNT(*) as dropdowns FROM nav_items WHERE type = "dropdown"');
    const [links] = await pool.execute('SELECT COUNT(*) as links FROM nav_items WHERE type = "link"');
    
    return {
      total: total[0].total,
      active: active[0].active,
      dropdowns: dropdowns[0].dropdowns,
      links: links[0].links
    };
  }
}

module.exports = Navbar;