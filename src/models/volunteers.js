import db from './db.js';

export const addVolunteer = async (userId, projectId) => {
    const result = await db.query(`
        INSERT INTO project_volunteer (user_id, project_id) VALUES ($1, $2)
        ON CONFLICT (user_id, project_id) DO NOTHING RETURNING project_id
    `, [userId, projectId]);
    return result.rowCount > 0;
};

export const removeVolunteer = async (userId, projectId) => {
    const result = await db.query(
        'DELETE FROM project_volunteer WHERE user_id = $1 AND project_id = $2',
        [userId, projectId]
    );
    return result.rowCount > 0;
};

export const isVolunteering = async (userId, projectId) => {
    const result = await db.query(
        'SELECT 1 FROM project_volunteer WHERE user_id = $1 AND project_id = $2',
        [userId, projectId]
    );
    return result.rowCount > 0;
};

export const getVolunteerProjects = async userId => {
    const result = await db.query(`
        SELECT project.project_id, project.title, project.date, project.location,
               organization.name AS organization_name
        FROM project_volunteer AS volunteer
        JOIN service_project AS project ON project.project_id = volunteer.project_id
        JOIN organization ON organization.organization_id = project.organization_id
        WHERE volunteer.user_id = $1
        ORDER BY project.date, project.project_id
    `, [userId]);
    return result.rows;
};
