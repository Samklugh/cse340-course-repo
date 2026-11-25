import db from './db.js';

const getAllCategories = async () => {
    const query = `
        SELECT category_id, name
        FROM public.category
        ORDER BY name;
    `;

    const result = await db.query(query);

    return result.rows;
};

const getCategoryDetails = async (categoryId) => {
    const query = `
        SELECT category_id, name
        FROM public.category
        WHERE category_id = $1;
    `;
    const result = await db.query(query, [categoryId]);
    return result.rows[0] || null;
};

const getCategoriesByProjectId = async (projectId) => {
    const query = `
        SELECT category.category_id, category.name
        FROM public.category AS category
        JOIN public.project_category AS membership
            ON category.category_id = membership.category_id
        WHERE membership.project_id = $1
        ORDER BY category.name;
    `;
    const result = await db.query(query, [projectId]);
    return result.rows;
};

const assignCategoryToProject = async (projectId, categoryId, client = db) => {
    await client.query(`
        INSERT INTO public.project_category (project_id, category_id)
        VALUES ($1, $2);
    `, [projectId, categoryId]);
};

const updateCategoryAssignments = async (projectId, categoryIds) => {
    const client = await db.connect();
    try {
        await client.query('BEGIN');
        // Serialize changes to the same project and verify that it exists.
        const project = await client.query(
            'SELECT project_id FROM public.service_project WHERE project_id = $1 FOR UPDATE',
            [projectId]
        );
        if (project.rows.length === 0) {
            const error = new Error('Project Not Found');
            error.status = 404;
            throw error;
        }
        await client.query('DELETE FROM public.project_category WHERE project_id = $1', [projectId]);
        for (const categoryId of new Set(categoryIds)) {
            await assignCategoryToProject(projectId, categoryId, client);
        }
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const createCategory = async (name) => {
    const result = await db.query('INSERT INTO public.category (name) VALUES ($1) RETURNING category_id', [name]);
    return result.rows[0].category_id;
};

const updateCategory = async (id, name) => {
    const result = await db.query('UPDATE public.category SET name = $1 WHERE category_id = $2 RETURNING category_id', [name, id]);
    if (!result.rows.length) {
        const error = new Error('Category Not Found');
        error.status = 404;
        throw error;
    }
    return result.rows[0].category_id;
};

export { getAllCategories, getCategoryDetails, getCategoriesByProjectId, updateCategoryAssignments, createCategory, updateCategory };
