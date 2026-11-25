// // console.log("Hello, Node.js!");
//
//
// import express from 'express';
//
// import { testConnection } from './src/models/db.js';
// import { getAllOrganizations } from './src/models/organizations.js';
// import { getAllProjects } from './src/models/projects.js';
// import { getAllCategories } from './src/models/categories.js';
// // Define the application environment
// const nodeEnv = process.env.NODE_ENV?.toLowerCase() || 'production';
//
// // Define the port number the server will listen on
// const port = process.env.PORT || 3000;
//
// const app = express();
//
// // app.get('/', (req, res) => {
//     // res.send('Hello, my name is Samson from Express!');
// // });
//
// // app.listen(port, () => {
// //   console.log(`Server is running at http://127.0.0.1:${port}`);
// //   console.log(`Environment: ${nodeEnv}`);
// // });
//
//
//
//
//
//
// // static HTML, paths, middleware, routes
//
//
// import { fileURLToPath } from 'url';
// import path from 'path';
//
// const fileName = fileURLToPath(import.meta.url);
// const directoryName = path.dirname(fileName);
//
//
// // Set EJS as the templating engine
// app.set('view engine', 'ejs');
//
// // Tell Express where to find your templates
// app.set('views', path.join(directoryName, 'src/views'));
//
// // Middleware to log all incoming requests
// app.use((req, res, next) => {
//     if (nodeEnv === 'development') {
//         console.log(`${req.method} ${req.url}`);
//     }
//     next(); // Pass control to the next middleware or route
// });

// // Middleware to make NODE_ENV available to all templates
// app.use((req, res, next) => {
//     res.locals.NODE_ENV = nodeEnv;
//     next();
// });
//
//
// /**
//   * Configure Express middleware
//   */
//
// // Serve static files from the public directory
// app.use(express.static(path.join(directoryName, 'public')));
//
//
// /**
//   * Routes
//   */
// // app.get('/', (req, res) => {
//     // res.sendFile(path.join(directoryName, 'src/views/home.html'));
// // });
// //
// // app.get('/organizations', (req, res) => {
//     // res.sendFile(path.join(directoryName, 'src/views/organizations.html'));
// // });
// //
// // app.get('/projects', (req, res) => {
//     // res.sendFile(path.join(directoryName, 'src/views/projects.html'));
// // });
// //
//
// /**
//  * updated Routes to render to allow ejs instead of html
//  */
// app.get('/', async (req, res) => {
//     const title = 'Home';
//     res.render('home', { title });
// });
//
//
// // app.get('/organizations', async (req, res) => {
//     // const title = 'Our Partner Organizations';
//     // res.render('organizations', { title });
// // });
//
//
// app.get('/organizations', async (req, res) => {
//     const organizations = await getAllOrganizations();
//     // console.log(organizations);
//
//     const title = 'Our Partner Organizations';
//     res.render('organizations', { title, organizations });
// });
//
// app.get('/projects', async (req, res) => {
//     const projects = await getAllProjects();
//     const title = 'Service Projects';
//     res.render('projects', { title, projects });
// });
//
// app.get('/categories', async (req, res) => {
//     const categories = await getAllCategories();
//     const title = 'Service Project Categories';
//     res.render('categories', { title, categories });
// });
//
// // Catch-all route for 404 errors
// app.use((req, res, next) => {
//     const err = new Error('Page Not Found');
//     err.status = 404;
//     next(err);
// });

// // Global error handler
// app.use((err, req, res, next) => {
//     // Log error details for debugging
//     console.error('Error occurred:', err.message);
//     console.error('Stack trace:', err.stack);

//     // Determine status and template
//     const status = err.status || 500;
//     const template = status === 404 ? '404' : '500';

//     // Prepare data for the template
//     const context = {
//         title: status === 404 ? 'Page Not Found' : 'Server Error',
//         error: err.message,
//         stack: err.stack
//     };

//     // Render the appropriate error template
//     res.status(status).render(`errors/${template}`, context);
// });
//
// app.listen(port, async () => {
//   try {
//     await testConnection();
//     const projects = await getAllProjects();
//     console.log('Service projects:', projects);
//     console.log(`Server is running at http://127.0.0.1:${port}`);
//     console.log(`Environment: ${nodeEnv}`);
//   } catch (error) {
//     console.error('Error initializing the application:', error);
//   }
// });




import express from 'express';
import session from 'express-session';
import { fileURLToPath } from 'url';
import path from 'path';
import { testConnection } from './src/models/db.js';
import router from './src/routes.js';
import flash from './src/middleware/flash.js';

// Define the application environment
const NODE_ENV = process.env.NODE_ENV?.toLowerCase() || 'production';

// Define the port number the server will listen on
const PORT = process.env.PORT || 3000;

const SESSION_SECRET = process.env.SESSION_SECRET;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

/**
  * Configure Express middleware
  */

// Set up session management
app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 60 * 60 * 1000 } // Session expires after 1 hour of inactivity
}));

// Use flash message middleware
app.use(flash);

// Allow Express to receive and process common POST data
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Set EJS as the templating engine
app.set('view engine', 'ejs');

// Tell Express where to find your templates
app.set('views', path.join(__dirname, 'src/views'));

// Middleware to log all incoming requests
app.use((req, res, next) => {
    if (NODE_ENV === 'development') {
        console.log(`${req.method} ${req.url}`);
    }
    next(); // Pass control to the next middleware or route
});

// Middleware to make NODE_ENV available to all templates
app.use((req, res, next) => {
    res.locals.NODE_ENV = NODE_ENV;
    next();
});

// Use the imported router to handle routes
app.use(router);

// Catch-all route for 404 errors
app.use((req, res, next) => {
    const err = new Error('Page Not Found');
    err.status = 404;
    next(err);
});

// Global error handler
app.use((err, req, res, next) => {
    // Log error details for debugging
    console.error('Error occurred:', err.message);
    console.error('Stack trace:', err.stack);
    
    // Determine status and template
    const status = err.status || 500;
    const template = status === 404 ? '404' : '500';
    
    // Prepare data for the template
    const context = {
        title: status === 404 ? 'Page Not Found' : 'Server Error',
        error: err.message,
        stack: err.stack
    };
    
    // Render the appropriate error template
    res.status(status).render(`errors/${template}`, context);
});

app.listen(PORT, async () => {
  try {
    await testConnection();
    console.log(`Server is running at http://127.0.0.1:${PORT}`);
    console.log(`Environment: ${NODE_ENV}`);
  } catch (error) {
    console.error('Error connecting to the database:', error);
  }
});
