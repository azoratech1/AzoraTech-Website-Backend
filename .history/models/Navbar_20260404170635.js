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
 // models/Navbar.js - Updated getNavbar method
static async getNavbar() {
  try {
    // Get all navigation items (excluding buttons)
    const [navItems] = await pool.execute(
      `SELECT id, parent_id, label, href, type, icon, class_name, 
              position, is_active, target, permission_required 
       FROM nav_items 
       WHERE is_active = TRUE AND type != 'button'
       ORDER BY position`
    );

    // Get CTA buttons separately
    const [ctaButtons] = await pool.execute(
      `SELECT id, label, href, type, icon, class_name, target, position
       FROM nav_items 
       WHERE is_active = TRUE AND type = 'button'
       ORDER BY position`
    );

    // Get navbar configuration
    const [config] = await pool.execute(
      `SELECT config_key, config_value FROM nav_config`
    );

    // Parse configuration
    const configObj = {};
    config.forEach(row => {
      try {
        if (typeof row.config_value === 'object' && row.config_value !== null) {
          configObj[row.config_key] = row.config_value;
        } else if (typeof row.config_value === 'string') {
          try {
            configObj[row.config_key] = JSON.parse(row.config_value);
          } catch (parseError) {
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

    // Build tree structure for main navigation only
    const mainNavItems = this.buildTree(navItems, null);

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