import { getVolunteerProjects } from '../models/volunteers.js';
import { body, validationResult } from 'express-validator';
import { createUser, getAllUsers, getUserByEmail } from '../models/users.js';
import { hashPassword, verifyPassword } from '../models/passwords.js';
export const registrationValidation = [
    body('name').trim().isLength({ min: 1, max: 150 }).withMessage('Enter a name of up to 150 characters.'),
    body('email').trim().isEmail().isLength({ max: 255 }).withMessage('Enter a valid email address.').toLowerCase(),
    body('password').isString().isLength({ min: 7, max: 128 }).withMessage('Use a password between 7 and 128 characters.')
];
export const loginValidation = [
    body('email').trim().isEmail().isLength({ max: 255 }).withMessage('Enter a valid email address.').toLowerCase(),
    body('password').isString().isLength({ min: 1, max: 128 }).withMessage('Enter your password.')
];
const form = (req, res, mode, status = 200, errors = []) => res.status(status).render('auth', {
    title: mode === 'register' ? 'Create an Account' : 'Log In', mode, errors,
    values: { name: req.body?.name || '', email: req.body?.email || '' }
});
export const showLoginForm = (req, res) => form(req, res, 'login');
export const showRegistrationForm = (req, res) => form(req, res, 'register');
export const processRegistrationForm = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return form(req, res, 'register', 400, errors.array().map(e => e.msg));
    try {
        await createUser(req.body.name, req.body.email, await hashPassword(req.body.password));
        req.flash('success', 'Account created. Please log in.');
        res.redirect('/login');
    } catch (error) {
        if (error.code !== '23505') return next(error);
        form(req, res, 'register', 400, ['An account with this email already exists.']);
    }
};
export const processLoginForm = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return form(req, res, 'login', 400, errors.array().map(e => e.msg));
    const user = await getUserByEmail(req.body.email);
    if (!user || !await verifyPassword(req.body.password, user.password_hash)) {
        return form(req, res, 'login', 400, ['Email or password is incorrect.']);
    }
    req.session.regenerate(error => {
        if (error) return next(error);
        req.session.userId = user.user_id;
        req.session.save(error => error ? next(error) : res.redirect('/dashboard'));
    });
};
export const logout = (req, res, next) => req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('connect.sid');
    res.redirect('/login');
});
export const showDashboard = async (req, res) => res.render('dashboard', {
    title: 'Your Dashboard', volunteerProjects: await getVolunteerProjects(req.user.user_id)
});
export const showUsersPage = async (req, res) => res.render('users', {
    title: 'Registered Users', users: await getAllUsers()
});
