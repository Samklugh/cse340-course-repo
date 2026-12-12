# CSE 340 Service Network

Express, EJS, and PostgreSQL service project directory.

## Local setup

1. Run `npm install`.
2. Set `DB_URL`, `SESSION_SECRET` (a long random value), and `NODE_ENV=development` in `.env`.
3. For a new database, run `src/setup.sql` first. For either an existing or new database, run `npm run setup:auth` to add the user table and create the required grader account.
4. Run `npm run dev`.

The grader account is `admin@example.com` / `cse340!`. The setup command resets this dedicated account's password and ensures its admin role. Public registration always creates ordinary users.

## Render

Use `npm ci` as the build command, `npm run setup:auth` as the pre-deploy command, and `npm start` as the start command. Set `DB_URL`, `SESSION_SECRET`, and `NODE_ENV=production` in Render. If the service plan has no pre-deploy command, run setup through a Render shell before testing. Sessions persist in PostgreSQL; the setup command creates the session table. HTTPS cookies are enabled in production.

## Access and verification

`/dashboard` requires login. `/users` and all create/edit/category-assignment routes require login and the admin role. Public directory pages remain available to visitors. Roles are loaded from the database on each request. Passwords use salted scrypt hashes; sessions regenerate after login and are destroyed at logout.

Run `npm test` for automated authorization, rendering, and password checks. For deployed acceptance testing, sign in as the grader and check the users list. Register an ordinary user, check that the dashboard hides the users link, then visit `/users` directly and verify the dashboard redirect and permission message. Log out and confirm `/dashboard` and `/users` redirect to login. Confirm the navigation switches between Log In/Register and Dashboard/Log Out.

## Volunteer signups (Week 6)

For an existing database, run `npm run setup:volunteers` after authentication setup. A fresh `src/setup.sql` now creates the user, session, and volunteer tables too; run `npm run setup:auth` to seed the grader account.

For Render, use `npm run setup:auth && npm run setup:volunteers` as the pre-deploy command (or run both in the service shell). Build with `npm ci` and start with `npm start`.

Signed-in users can join or leave a project from its details page. The dashboard shows all their signups and removal controls, including past projects. Signup changes use POST forms, require login, and always act on the authenticated user. Duplicate signups are harmless. Visitors see no volunteer controls.

Run `npm run verify:volunteers` for HTTP/database acceptance checks. This uses the configured database and creates temporary test users, an organization, and two projects, then removes those fixtures.
