// Import any needed model functions
import { getAllCategories, getCategoryDetails } from '../models/categories.js';
import { getProjectsByCategoryId } from '../models/projects.js';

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

export { showCategoriesPage, showCategoryDetailsPage };
