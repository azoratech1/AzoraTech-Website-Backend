// models/ServicePage.js
const { pool } = require('../config/database');

class ServicePage {
    // Get all service pages
    static async getAll(filters = {}) {
        let query = `SELECT id, slug, title, meta_title, meta_description, 
                     hero_title, is_published, views, created_at, updated_at 
                     FROM service_pages WHERE 1=1`;
        const values = [];
        
        if (filters.is_published !== undefined) {
            query += ' AND is_published = ?';
            values.push(filters.is_published);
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
        return rows;
    }
    
    // Get single service page by slug
    static async getBySlug(slug) {
        const [rows] = await pool.execute(
            'SELECT * FROM service_pages WHERE slug = ?',
            [slug]
        );
        
        if (rows.length === 0) return null;
        
        const page = rows[0];
        
        // Parse JSON fields
        const jsonFields = ['about_features', 'services_list', 'process_steps', 
                           'pricing_plans', 'testimonials_list', 'faq_items', 
                           'custom_sections', 'schema_markup'];
        
        jsonFields.forEach(field => {
            if (page[field]) {
                try {
                    page[field] = typeof page[field] === 'string' 
                        ? JSON.parse(page[field]) 
                        : page[field];
                } catch (e) {
                    page[field] = null;
                }
            }
        });
        
        // Increment views
        await pool.execute(
            'UPDATE service_pages SET views = views + 1 WHERE id = ?',
            [page.id]
        );
        
        return page;
    }
    
    // Get single service page by ID
    static async getById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM service_pages WHERE id = ?',
            [id]
        );
        
        if (rows.length === 0) return null;
        
        const page = rows[0];
        
        // Parse JSON fields
        const jsonFields = ['about_features', 'services_list', 'process_steps', 
                           'pricing_plans', 'testimonials_list', 'faq_items', 
                           'custom_sections', 'schema_markup'];
        
        jsonFields.forEach(field => {
            if (page[field]) {
                try {
                    page[field] = typeof page[field] === 'string' 
                        ? JSON.parse(page[field]) 
                        : page[field];
                } catch (e) {
                    page[field] = null;
                }
            }
        });
        
        return page;
    }
    
    // Create service page
    // static async create(data) {
    //     const [result] = await pool.execute(
    //         `INSERT INTO service_pages (
    //             slug, title, meta_title, meta_description, meta_keywords,
    //             hero_title, hero_subtitle, hero_description, hero_overlay_color, hero_text_color,
    //             about_title, about_content, about_features,
    //             services_title, services_subtitle, services_list,
    //             process_title, process_subtitle, process_steps,
    //             pricing_title, pricing_subtitle, pricing_plans,
    //             testimonials_title, testimonials_subtitle, testimonials_list,
    //             faq_title, faq_subtitle, faq_items,
    //             cta_title, cta_subtitle, cta_button_text, cta_button_link, cta_button_style, cta_background_color,
    //             custom_sections, canonical_url, robots, schema_markup,
    //             is_published, published_at, template_name, sidebar_enabled, sidebar_content, breadcrumb_enabled
    //         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    //         [
    //             data.slug, data.title, data.meta_title, data.meta_description, data.meta_keywords,
    //             data.hero_title, data.hero_subtitle, data.hero_description, data.hero_overlay_color, data.hero_text_color,
    //             data.about_title, data.about_content, data.about_features ? JSON.stringify(data.about_features) : null,
    //             data.services_title, data.services_subtitle, data.services_list ? JSON.stringify(data.services_list) : null,
    //             data.process_title, data.process_subtitle, data.process_steps ? JSON.stringify(data.process_steps) : null,
    //             data.pricing_title, data.pricing_subtitle, data.pricing_plans ? JSON.stringify(data.pricing_plans) : null,
    //             data.testimonials_title, data.testimonials_subtitle, data.testimonials_list ? JSON.stringify(data.testimonials_list) : null,
    //             data.faq_title, data.faq_subtitle, data.faq_items ? JSON.stringify(data.faq_items) : null,
    //             data.cta_title, data.cta_subtitle, data.cta_button_text, data.cta_button_link, data.cta_button_style, data.cta_background_color,
    //             data.custom_sections ? JSON.stringify(data.custom_sections) : null,
    //             data.canonical_url, data.robots, data.schema_markup ? JSON.stringify(data.schema_markup) : null,
    //             data.is_published || 0, data.is_published ? new Date() : null,
    //             data.template_name || 'default', data.sidebar_enabled || 0, data.sidebar_content, data.breadcrumb_enabled !== false ? 1 : 0
    //         ]
    //     );
        
    //     return this.getById(result.insertId);
    // }
    // Create service page
static async create(data) {
    // Helper function to convert undefined to null
    const toNull = (value) => value === undefined ? null : value;
    
    const [result] = await pool.execute(
        `INSERT INTO service_pages (
            slug, title, meta_title, meta_description, meta_keywords,
            hero_title, hero_subtitle, hero_description, hero_overlay_color, hero_text_color,
            about_title, about_content, about_features,
            services_title, services_subtitle, services_list,
            process_title, process_subtitle, process_steps,
            pricing_title, pricing_subtitle, pricing_plans,
            testimonials_title, testimonials_subtitle, testimonials_list,
            faq_title, faq_subtitle, faq_items,
            cta_title, cta_subtitle, cta_button_text, cta_button_link, cta_button_style, cta_background_color,
            custom_sections, canonical_url, robots, schema_markup,
            is_published, published_at, template_name, sidebar_enabled, sidebar_content, breadcrumb_enabled
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            toNull(data.slug), toNull(data.title), toNull(data.meta_title), toNull(data.meta_description), toNull(data.meta_keywords),
            toNull(data.hero_title), toNull(data.hero_subtitle), toNull(data.hero_description), toNull(data.hero_overlay_color), toNull(data.hero_text_color),
            toNull(data.about_title), toNull(data.about_content), data.about_features ? JSON.stringify(data.about_features) : null,
            toNull(data.services_title), toNull(data.services_subtitle), data.services_list ? JSON.stringify(data.services_list) : null,
            toNull(data.process_title), toNull(data.process_subtitle), data.process_steps ? JSON.stringify(data.process_steps) : null,
            toNull(data.pricing_title), toNull(data.pricing_subtitle), data.pricing_plans ? JSON.stringify(data.pricing_plans) : null,
            toNull(data.testimonials_title), toNull(data.testimonials_subtitle), data.testimonials_list ? JSON.stringify(data.testimonials_list) : null,
            toNull(data.faq_title), toNull(data.faq_subtitle), data.faq_items ? JSON.stringify(data.faq_items) : null,
            toNull(data.cta_title), toNull(data.cta_subtitle), toNull(data.cta_button_text), toNull(data.cta_button_link), toNull(data.cta_button_style), toNull(data.cta_background_color),
            data.custom_sections ? JSON.stringify(data.custom_sections) : null,
            toNull(data.canonical_url), toNull(data.robots), data.schema_markup ? JSON.stringify(data.schema_markup) : null,
            data.is_published ? 1 : 0, data.is_published ? new Date() : null,
            toNull(data.template_name) || 'default', data.sidebar_enabled ? 1 : 0, toNull(data.sidebar_content), data.breadcrumb_enabled !== false ? 1 : 0
        ]
    );
    
    return this.getById(result.insertId);
}
    // Update service page
    static async update(id, data) {
        const updates = [];
        const values = [];
        
        const fields = [
            'slug', 'title', 'meta_title', 'meta_description', 'meta_keywords',
            'hero_title', 'hero_subtitle', 'hero_description', 'hero_overlay_color', 'hero_text_color',
            'about_title', 'about_content', 'about_features',
            'services_title', 'services_subtitle', 'services_list',
            'process_title', 'process_subtitle', 'process_steps',
            'pricing_title', 'pricing_subtitle', 'pricing_plans',
            'testimonials_title', 'testimonials_subtitle', 'testimonials_list',
            'faq_title', 'faq_subtitle', 'faq_items',
            'cta_title', 'cta_subtitle', 'cta_button_text', 'cta_button_link', 'cta_button_style', 'cta_background_color',
            'custom_sections', 'canonical_url', 'robots', 'schema_markup',
            'is_published', 'template_name', 'sidebar_enabled', 'sidebar_content', 'breadcrumb_enabled'
        ];
        
        for (const field of fields) {
            if (data[field] !== undefined) {
                updates.push(`${field} = ?`);
                
                // Stringify JSON fields
                if (['about_features', 'services_list', 'process_steps', 'pricing_plans', 
                     'testimonials_list', 'faq_items', 'custom_sections', 'schema_markup'].includes(field)) {
                    values.push(data[field] ? JSON.stringify(data[field]) : null);
                } else {
                    values.push(data[field]);
                }
            }
        }
        
        if (data.is_published && !data.published_at) {
            updates.push('published_at = ?');
            values.push(new Date());
        }
        
        if (updates.length === 0) return this.getById(id);
        
        values.push(id);
        await pool.execute(
            `UPDATE service_pages SET ${updates.join(', ')} WHERE id = ?`,
            values
        );
        
        return this.getById(id);
    }
    
    // Delete service page
    static async delete(id) {
        const [result] = await pool.execute('DELETE FROM service_pages WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    
    // Get all slugs for dynamic routing
    static async getAllSlugs() {
        const [rows] = await pool.execute(
            'SELECT slug FROM service_pages WHERE is_published = 1'
        );
        return rows.map(row => row.slug);
    }
    
    // Save revision
    static async saveRevision(servicePageId, revisionData, revisionNote, createdBy) {
        const [result] = await pool.execute(
            `INSERT INTO service_page_revisions (service_page_id, revision_data, revision_note, created_by)
             VALUES (?, ?, ?, ?)`,
            [servicePageId, JSON.stringify(revisionData), revisionNote, createdBy]
        );
        return result.insertId;
    }
    
    // Get revisions
    static async getRevisions(servicePageId) {
        const [rows] = await pool.execute(
            `SELECT * FROM service_page_revisions 
             WHERE service_page_id = ? 
             ORDER BY created_at DESC`,
            [servicePageId]
        );
        return rows;
    }
    
    // Get statistics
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