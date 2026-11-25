// Import any needed model functions
import { getAllCategories, getCategoryDetails, getCategoriesByProjectId, updateCategoryAssignments, createCategory, updateCategory } from '../models/categories.js';
import { body, validationResult } from 'express-validator';
import { getProjectsByCategoryId, getProjectDetails } from '../models/projects.js';

// Define any controller functions
const showCategoriesPage = async (req, res) => {
    const categories = await getAllCategories();
    const title = 'Service Categories';

    res.render('categories', { title, categories });
};  

// Export any controller functions
const showCategoryDetailsPage = async (req, res, next) => {
    const categoryId = req.params.id;
    const categoryDetails = await getCategoryDetails(categoryId);
    if (!categoryDetails) {
        const error = new Error('Category Not Found');
        error.status = 404;
        return next(error);
    }
    const projects = await getProjectsByCategoryId(categoryId);
    res.render('category', { title: categoryDetails.name, categoryDetails, projects });
};

const showAssignCategoriesForm = async (req, res, next) => {
    const projectId = req.params.projectId;
    const projectDetails = await getProjectDetails(projectId);
    if (!projectDetails) {
        const error = new Error('Project Not Found');
        error.status = 404;
        return next(error);
    }
    const categories = await getAllCategories();
    const assignedCategories = await getCategoriesByProjectId(projectId);
    const title = 'Assign Categories to Project';
    res.render('assign-categories', { title, projectId, projectDetails, categories, assignedCategories });
};

const processAssignCategoriesForm = async (req, res) => {
    const projectId = req.params.projectId;
    const selectedCategoryIds = req.body.categoryIds ?? [];
    const categoryIds = Array.isArray(selectedCategoryIds) ? selectedCategoryIds : [selectedCategoryIds];
    if (categoryIds.some(id => typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || Number(id) > 2147483647)) {
        req.flash('error', 'Please select valid categories.');
        return res.redirect(`/assign-categories/${projectId}`);
    }
    const categories = await getAllCategories();
    const validIds = new Set(categories.map(category => String(category.category_id)));
    if (categoryIds.some(id => !validIds.has(id))) {
        req.flash('error', 'Please select valid categories.');
        return res.redirect(`/assign-categories/${projectId}`);
    }
    await updateCategoryAssignments(projectId, categoryIds);
    req.flash('success', 'Categories updated successfully.');
    res.redirect(`/project/${projectId}`);
};

const categoryValidation = [
    body('name').trim()
        .notEmpty().withMessage('Category name is required')
        .isLength({ min: 3, max: 100 }).withMessage('Category name must be between 3 and 100 characters')
];

const showNewCategoryForm = (req, res) => {
    res.render('new-category', { title: 'Add New Category' });
};

const showEditCategoryForm = async (req, res, next) => {
    const categoryDetails = await getCategoryDetails(req.params.id);
    if (!categoryDetails) {
        const error = new Error('Category Not Found');
        error.status = 404;
        return next(error);
    }
    res.render('edit-category', { title: 'Edit Category', categoryDetails });
};

const processNewCategoryForm = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        errors.array().forEach(error => req.flash('error', error.msg));
        return res.redirect('/new-category');
    }
    try {
        const id = await createCategory(req.body.name);
        req.flash('success', 'Category created successfully!');
        res.redirect(`/category/${id}`);
    } catch (error) {
        if (error.code !== '23505') return next(error);
        req.flash('error', 'A category with this name already exists.');
        res.redirect('/new-category');
    }
};

const processEditCategoryForm = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        errors.array().forEach(error => req.flash('error', error.msg));
        return res.redirect(`/edit-category/${req.params.id}`);
    }
    try {
        await updateCategory(req.params.id, req.body.name);
        req.flash('success', 'Category updated successfully!');
        res.redirect(`/category/${req.params.id}`);
    } catch (error) {
        if (error.code !== '23505') return next(error);
        req.flash('error', 'A category with this name already exists.');
        res.redirect(`/edit-category/${req.params.id}`);
    }
};

export { showCategoriesPage, showCategoryDetailsPage, showAssignCategoriesForm, processAssignCategoriesForm,
    categoryValidation, showNewCategoryForm, showEditCategoryForm, processNewCategoryForm, processEditCategoryForm };
