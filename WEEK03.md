# Week 03

## Run

Install dependencies with `npm ci`. Set `DB_URL` in a local `.env` file to your PostgreSQL connection string. For a new database, run `src/setup.sql` once; do not rerun it against an existing database.

Run `node --env-file=.env server.js`, then visit `http://localhost:3000`.

## Features

- `/organizations` and `/organization/:id`: partner information and project links.
- `/projects`: the next five projects, starting today, ordered by date and ID.
- `/project/:id`: project details, linked partner, and linked category tags.
- `/categories` and `/category/:id`: linked categories and all projects in a category.
- Invalid or missing IDs return 404. `/test-error` exercises the 500 page.

Queries stay in models, page preparation stays in controllers, and routes stay in `src/routes.js`.

## Verify

Run `node --env-file=.env scripts/verify-week03.js`. The checks use read-only database queries and a temporary production server on port 43173. They cover memberships, detail pages, links, upcoming projects, empty states, escaped output, and error responses.

## Deploy

Use `npm ci` as the build command and `npm start` as the start command. Configure `DB_URL` and `NODE_ENV=production` in your hosting service; the server uses its supplied `PORT`. Keep `.env` out of source control. The database must contain the tables in `src/setup.sql`, including `category` and `project_category`.

After deployment, check organization, project, and category links, an unknown URL (404), and `/test-error` (500 without debugging details).
