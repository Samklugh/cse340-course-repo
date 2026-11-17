// Import any needed model functions
import { getAllProjects, getProjectDetails } from '../models/projects.js';
import { getCategoriesByProjectId } from '../models/categories.js';

// Define any controller functions
const showProjectsPage = async (req, res) => {
    const projects = await getAllProjects();
    const title = 'Service Projects';

    res.render('projects', { title, projects });
};  

// Export any controller functions
const showProjectDetailsPage = async (req, res, next) => {
    const projectId = req.params.id;
    const projectDetails = await getProjectDetails(projectId);
    if (!projectDetails) {
        const error = new Error('Project Not Found');
        error.status = 404;
        return next(error);
    }
    const categories = await getCategoriesByProjectId(projectId);
    res.render('project', { title: projectDetails.title, projectDetails, categories });
};

export { showProjectsPage, showProjectDetailsPage };
