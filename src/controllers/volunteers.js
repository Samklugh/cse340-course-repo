import { addVolunteer, removeVolunteer } from '../models/volunteers.js';
import { getProjectDetails } from '../models/projects.js';

const updateSignup = joining => async (req, res, next) => {
    const projectId = req.params.projectId;
    if (!await getProjectDetails(projectId)) {
        const error = new Error('Project Not Found');
        error.status = 404;
        return next(error);
    }
    // Identity always comes from the authenticated session, never submitted form data.
    const changed = await (joining ? addVolunteer : removeVolunteer)(req.user.user_id, projectId);
    req.flash('success', joining
        ? (changed ? 'You are now volunteering for this project.' : 'You are already volunteering for this project.')
        : (changed ? 'Your volunteer signup has been removed.' : 'You are not signed up for this project.'));
    // Only allow the two known destinations, rather than an arbitrary redirect URL.
    res.redirect(req.body.returnTo === 'dashboard' ? '/dashboard' : `/project/${projectId}`);
};

export const volunteerForProject = updateSignup(true);
export const removeVolunteerSignup = updateSignup(false);
