// models/ServicePage.js - Simplified version
const { pool } = require('../config/database');

class ServicePage {
    static async getAll(filters = {}) {
        let query = `SELECT id, slug, title, meta_title, meta_description, 
                     hero_title, is_published, views, created_at, updated_at 
                     FROM service_pages WHERE 1=1`;
        const values = [];
        
       if (filters.is_published !== undefined && !isNaN(filters.is_published)) {
    query += ' AND is_published = ?';
    values.push(Number(filters.is_published));
  }
        if (filters.search) {
            query += ' AND (title LIKE ? OR slug LIKE ?)';
            values.push(`%${filters.search}%`, `%${filters.search}%`);
        }
        
        query += ' ORDER BY created_at DESC';
        
        if (filters.limit) {
            query += ' LIMIT ?';
            values.push(parseInt(filters.limit));
        }
        
        const [rows] = await pool.execute(query, values);
         console.log('Final SQL:', query);
    console.log('Values:', values);
    console.log('DB rows:', rows.length);
        return rows;
    }
    
    static async getBySlug(slug) {
        const [rows] = await pool.execute('SELECT * FROM service_pages WHERE slug = ?', [slug]);
        if (rows.length === 0) return null;
        
        const page = rows[0];
        
        // Parse JSON fields
        const jsonFields = ['about_features', 'services_list', 'process_steps', 
                           'pricing_plans', 'testimonials_list', 'faq_items', 
                           'custom_sections', 'schema_markup'];
        
        jsonFields.forEach(field => {
            if (page[field]) {
                try {
                    page[field] = JSON.parse(page[field]);
                } catch (e) {
                    page[field] = null;
                }
            }
        });
        
        // Increment views
        await pool.execute('UPDATE service_pages SET views = views + 1 WHERE id = ?', [page.id]);
        
        return page;
    }
    
    static async getById(id) {
        const [rows] = await pool.execute('SELECT * FROM service_pages WHERE id = ?', [id]);
        if (rows.length === 0) return null;
        
        const page = rows[0];
        const jsonFields = ['about_features', 'services_list', 'process_steps', 
                           'pricing_plans', 'testimonials_list', 'faq_items', 
                           'custom_sections', 'schema_markup'];
        
        jsonFields.forEach(field => {
            if (page[field]) {
                try {
                    page[field] = JSON.parse(page[field]);
                } catch (e) {
                    page[field] = null;
                }
            }
        });
        
        return page;
    }
    
    static async create(data) {
        // Build insert query dynamically
        const fields = [];
        const placeholders = [];
        const values = [];
        
        // Map of database fields to values
        const fieldMap = {
            slug: data.slug,
            title: data.title,
            meta_title: data.meta_title,
            meta_description: data.meta_description,
            meta_keywords: data.meta_keywords,
            hero_title: data.hero_title,
            hero_subtitle: data.hero_subtitle,
            hero_description: data.hero_description,
            hero_overlay_color: data.hero_overlay_color,
            hero_text_color: data.hero_text_color,
            about_title: data.about_title,
            about_content: data.about_content,
            about_features: data.about_features ? JSON.stringify(data.about_features) : null,
            services_title: data.services_title,
            services_subtitle: data.services_subtitle,
            services_list: data.services_list ? JSON.stringify(data.services_list) : null,
            process_title: data.process_title,
            process_subtitle: data.process_subtitle,
            process_steps: data.process_steps ? JSON.stringify(data.process_steps) : null,
            pricing_title: data.pricing_title,
            pricing_subtitle: data.pricing_subtitle,
            pricing_plans: data.pricing_plans ? JSON.stringify(data.pricing_plans) : null,
            testimonials_title: data.testimonials_title,
            testimonials_subtitle: data.testimonials_subtitle,
            testimonials_list: data.testimonials_list ? JSON.stringify(data.testimonials_list) : null,
            faq_title: data.faq_title,
            faq_subtitle: data.faq_subtitle,
            faq_items: data.faq_items ? JSON.stringify(data.faq_items) : null,
            cta_title: data.cta_title,
            cta_subtitle: data.cta_subtitle,
            cta_button_text: data.cta_button_text,
            cta_button_link: data.cta_button_link,
            cta_button_style: data.cta_button_style,
            cta_background_color: data.cta_background_color,
            custom_sections: data.custom_sections ? JSON.stringify(data.custom_sections) : null,
            canonical_url: data.canonical_url,
            robots: data.robots,
            schema_markup: data.schema_markup ? JSON.stringify(data.schema_markup) : null,
            is_published: data.is_published || 0,
            published_at: data.is_published ? new Date() : null,
            template_name: data.template_name || 'default',
            sidebar_enabled: data.sidebar_enabled || 0,
            sidebar_content: data.sidebar_content,
            breadcrumb_enabled: data.breadcrumb_enabled !== false ? 1 : 0
        };
        
        // Only include fields that have values
        for (const [key, value] of Object.entries(fieldMap)) {
            if (value !== undefined && value !== null) {
                fields.push(key);
                placeholders.push('?');
                values.push(value);
            }
        }
        
        const query = `INSERT INTO service_pages (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`;
        const [result] = await pool.execute(query, values);
        
        return this.getById(result.insertId);
    }
    
    static async update(id, data) {
        const updates = [];
        const values = [];
        
        // Map of database fields to values
        const fieldMap = {
            slug: data.slug,
            title: data.title,
            meta_title: data.meta_title,
            meta_description: data.meta_description,
            meta_keywords: data.meta_keywords,
            hero_title: data.hero_title,
            hero_subtitle: data.hero_subtitle,
            hero_description: data.hero_description,
            hero_overlay_color: data.hero_overlay_color,
            hero_text_color: data.hero_text_color,
            about_title: data.about_title,
            about_content: data.about_content,
            about_features: data.about_features ? JSON.stringify(data.about_features) : null,
            services_title: data.services_title,
            services_subtitle: data.services_subtitle,
            services_list: data.services_list ? JSON.stringify(data.services_list) : null,
            process_title: data.process_title,
            process_subtitle: data.process_subtitle,
            process_steps: data.process_steps ? JSON.stringify(data.process_steps) : null,
            pricing_title: data.pricing_title,
            pricing_subtitle: data.pricing_subtitle,
            pricing_plans: data.pricing_plans ? JSON.stringify(data.pricing_plans) : null,
            testimonials_title: data.testimonials_title,
            testimonials_subtitle: data.testimonials_subtitle,
            testimonials_list: data.testimonials_list ? JSON.stringify(data.testimonials_list) : null,
            faq_title: data.faq_title,
            faq_subtitle: data.faq_subtitle,
            faq_items: data.faq_items ? JSON.stringify(data.faq_items) : null,
            cta_title: data.cta_title,
            cta_subtitle: data.cta_subtitle,
            cta_button_text: data.cta_button_text,
            cta_button_link: data.cta_button_link,
            cta_button_style: data.cta_button_style,
            cta_background_color: data.cta_background_color,
            custom_sections: data.custom_sections ? JSON.stringify(data.custom_sections) : null,
            canonical_url: data.canonical_url,
            robots: data.robots,
            schema_markup: data.schema_markup ? JSON.stringify(data.schema_markup) : null,
            is_published: data.is_published,
            template_name: data.template_name,
            sidebar_enabled: data.sidebar_enabled,
            sidebar_content: data.sidebar_content,
            breadcrumb_enabled: data.breadcrumb_enabled
        };
        
        for (const [key, value] of Object.entries(fieldMap)) {
            if (value !== undefined && value !== null) {
                updates.push(`${key} = ?`);
                values.push(value);
            }
        }
        
        if (data.is_published && !data.published_at) {
            updates.push('published_at = ?');
            values.push(new Date());
        }
        
        if (updates.length === 0) return this.getById(id);
        
        values.push(id);
        const query = `UPDATE service_pages SET ${updates.join(', ')} WHERE id = ?`;
        await pool.execute(query, values);
        
        return this.getById(id);
    }
    
    static async delete(id) {
        const [result] = await pool.execute('DELETE FROM service_pages WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    
    static async getAllSlugs() {
        const [rows] = await pool.execute('SELECT slug FROM service_pages WHERE is_published = 1');
        return rows.map(row => row.slug);
    }
    
    static async getStats() {
        const [total] = await pool.execute('SELECT COUNT(*) as total FROM service_pages');
        const [published] = await pool.execute('SELECT COUNT(*) as published FROM service_pages WHERE is_published = 1');
        const [totalViews] = await pool.execute('SELECT SUM(views) as total_views FROM service_pages');
        
        return {
            total: total[0].total,
            published: published[0].published,
            draft: total[0].total - published[0].published,
            totalViews: totalViews[0].total_views || 0
        };
    }
}

module.exports = ServicePage;