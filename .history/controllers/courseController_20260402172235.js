// Course.js - Create method
static async create(data) {
  try {
    const query = `
      INSERT INTO courses (
        title, description, duration, price, category, level, 
        highlights, featured, trending, image, image_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;
    
    const values = [
      data.title,
      data.description,
      data.duration,
      data.price,
      data.category,
      data.level || 'Beginner',
      JSON.stringify(data.highlights || []),
      data.featured || 0,
      data.trending || 0,
      data.image || null,
      data.image_url || null
    ];
    
    const [result] = await db.execute(query, values);
    
    if (result.affectedRows === 0) {
      return null;
    }
    
    return await this.getById(result.insertId);
  } catch (error) {
    console.error('Error creating course:', error);
    throw error;
  }
}