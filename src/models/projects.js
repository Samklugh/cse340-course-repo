import db from './db.js';

const getAllProjects = async () => {
    const query = `
        SELECT project.project_id, project.organization_id, project.title,
               project.description, project.location, project.date,
               organization.name AS organization_name
        FROM public.service_project AS project
        JOIN public.organization AS organization
            ON project.organization_id = organization.organization_id
        WHERE project.date >= CURRENT_DATE
        ORDER BY project.date, project.project_id
        LIMIT 5;
    `;

    const result = await db.query(query);

    return result.rows;
};



const getProjectsByOrganizationId = async (organizationId) => {
      const query = `
        SELECT
          project_id,
          organization_id,
          title,
          description,
          location,
          date
        FROM public.service_project
        WHERE organization_id = $1
        ORDER BY date;
      `;
      
      const queryParams = [organizationId];
      const result = await db.query(query, queryParams);

      return result.rows;
};

// Export the model functions
const getProjectDetails = async (projectId) => {
    const query = `
        SELECT project.*, organization.name AS organization_name
        FROM public.service_project AS project
        JOIN public.organization AS organization
            ON project.organization_id = organization.organization_id
        WHERE project.project_id = $1;
    `;
    const result = await db.query(query, [projectId]);
    return result.rows[0] || null;
};

const getProjectsByCategoryId = async (categoryId) => {
    const query = `
        SELECT project.*
        FROM public.service_project AS project
        JOIN public.project_category AS membership
            ON project.project_id = membership.project_id
        WHERE membership.category_id = $1
        ORDER BY project.date, project.project_id;
    `;
    const result = await db.query(query, [categoryId]);
    return result.rows;
};

const createProject = async (title, description, location, date, organizationId) => {
    const query = `
        INSERT INTO public.service_project (title, description, location, date, organization_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING project_id;
    `;
    const queryParams = [title, description, location, date, organizationId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new project with ID:', result.rows[0].project_id);
    }

    return result.rows[0].project_id;
};

const updateProject = async (id, title, description, location, date, organizationId) => {
    const result = await db.query(`
        UPDATE public.service_project
        SET title = $1, description = $2, location = $3, date = $4, organization_id = $5
        WHERE project_id = $6 RETURNING project_id;
    `, [title, description, location, date, organizationId, id]);
    if (!result.rows.length) {
        const error = new Error('Project Not Found');
        error.status = 404;
        throw error;
    }
    return result.rows[0].project_id;
};

export { getAllProjects, getProjectsByOrganizationId, getProjectDetails, getProjectsByCategoryId, createProject, updateProject };
