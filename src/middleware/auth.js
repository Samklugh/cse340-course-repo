import { getUserById } from '../models/users.js';
export const loadUser = async (req, res, next) => {
    res.locals.currentUser = req.session.userId ? await getUserById(req.session.userId) : null;
    req.user = res.locals.currentUser;
    next();
};
export const requireLogin = (req, res, next) => {
    if (req.user) return next();
    req.flash('error', 'Please log in to continue.');
    res.redirect('/login');
};
export const requireRole = role => (req, res, next) => {
    if (req.user?.role === role) return next();
    req.flash('error', 'Administrator access is required to view that page.');
    res.redirect('/dashboard');
};
