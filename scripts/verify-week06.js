import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import db from '../src/models/db.js';
import { createUser, getUserByEmail } from '../src/models/users.js';
import { hashPassword } from '../src/models/passwords.js';
import { getVolunteerProjects, isVolunteering } from '../src/models/volunteers.js';
const port = 3128;
const base = `http://127.0.0.1:${port}`;
const marker = `volunteer-test-${Date.now()}`;
const users = [];
let organizationId;
let child;
const request = (path, data, cookie) => fetch(base + path, {
    method: data === undefined ? 'GET' : 'POST', redirect: 'manual',
    headers: { ...(data === undefined ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }),
        ...(cookie ? { Cookie: cookie } : {}) },
    body: data === undefined ? undefined : new URLSearchParams(data)
});
const login = async email => {
    const response = await request('/login', { email, password: 'volunteer-test-password' });
    assert.equal(response.status, 302);
    return response.headers.get('set-cookie').split(';')[0];
};
const projectHtml = async (id, cookie) => {
    const response = await request(`/project/${id}`, undefined, cookie);
    assert.equal(response.status, 200);
    return response.text();
};
try {
    organizationId = (await db.query(`INSERT INTO organization (name, description, contact_email, logo_filename)
        VALUES ($1, 'Test fixture', 'fixture@example.com', 'placeholder-logo.png') RETURNING organization_id`, [marker])).rows[0].organization_id;
    const projects = (await db.query(`INSERT INTO service_project (organization_id, title, description, location, date)
        VALUES ($1, $2, 'Test fixture', 'Test location', '2027-04-01'),
               ($1, $3, 'Test fixture', 'Test location', '2027-04-02') RETURNING project_id`,
        [organizationId, `${marker} first`, `${marker} second`])).rows.map(row => row.project_id);
    for (let index = 0; index < 2; index++) {
        const email = `${marker}-${index}@example.com`;
        await createUser('Volunteer Test', email, await hashPassword('volunteer-test-password'));
        users.push(await getUserByEmail(email));
    }
    child = spawn(process.execPath, ['--env-file-if-exists=.env', 'server.js'], {
        env: { ...process.env, PORT: String(port), NODE_ENV: 'development', ENABLE_SQL_LOGGING: 'false' }, stdio: 'ignore'
    });
    let ready = false;
    for (let index = 0; index < 40; index++) {
        try { await request('/login'); ready = true; break; }
        catch { await new Promise(resolve => setTimeout(resolve, 250)); }
    }
    assert.ok(ready, 'Server must start');
    assert.doesNotMatch(await projectHtml(projects[0]), /volunteer-heading|\/volunteer/);
    for (const suffix of ['volunteer', 'volunteer/remove']) {
        const response = await request(`/project/${projects[0]}/${suffix}`, {});
        assert.equal(response.headers.get('location'), '/login');
    }
    const cookieA = await login(users[0].email);
    const cookieB = await login(users[1].email);
    assert.match(await projectHtml(projects[0], cookieA), /Volunteer for this project/);
    assert.match(await (await request('/dashboard', undefined, cookieA)).text(), /not signed up for any projects/);
    for (const projectId of projects) {
        for (let duplicate = 0; duplicate < 2; duplicate++) {
            const response = await request(`/project/${projectId}/volunteer`, { userId: users[1].user_id }, cookieA);
            assert.equal(response.headers.get('location'), `/project/${projectId}`);
        }
    }
    assert.equal((await getVolunteerProjects(users[0].user_id)).length, 2);
    assert.equal((await getVolunteerProjects(users[1].user_id)).length, 0);
    await request(`/project/${projects[0]}/volunteer`, {}, cookieB);
    assert.equal((await db.query('SELECT COUNT(*)::int AS count FROM project_volunteer WHERE project_id = $1', [projects[0]])).rows[0].count, 2);
    const joined = await projectHtml(projects[0], cookieA);
    assert.match(joined, /You are volunteering for this project/);
    assert.match(joined, /volunteer\/remove/);
    assert.doesNotMatch(joined, />Volunteer for this project</);
    const dashboard = await (await request('/dashboard', undefined, cookieA)).text();
    for (const id of projects) assert.ok(dashboard.includes(`action="/project/${id}/volunteer/remove"`));
    await request(`/project/${projects[0]}/volunteer/remove`, { userId: users[0].user_id }, cookieB);
    assert.equal(await isVolunteering(users[0].user_id, projects[0]), true);
    assert.equal(await isVolunteering(users[1].user_id, projects[0]), false);
    for (const id of projects) {
        const response = await request(`/project/${id}/volunteer/remove`, { returnTo: 'dashboard' }, cookieA);
        assert.equal(response.headers.get('location'), '/dashboard');
    }
    assert.equal((await getVolunteerProjects(users[0].user_id)).length, 0);
    assert.match(await projectHtml(projects[0], cookieA), /Volunteer for this project/);
    assert.equal((await request(`/project/${projects[0]}/volunteer/remove`, {}, cookieA)).status, 302);
    assert.equal((await request('/project/not-a-number/volunteer', {}, cookieA)).status, 404);
    assert.equal((await request('/project/2147483647/volunteer', {}, cookieA)).status, 404);
    assert.equal((await request(`/project/${projects[0]}/volunteer`, undefined, cookieA)).status, 404);
    const safeRedirect = await request(`/project/${projects[0]}/volunteer`, { returnTo: 'https://example.com' }, cookieA);
    assert.equal(safeRedirect.headers.get('location'), `/project/${projects[0]}`);
    console.log('Volunteer HTTP/database checks passed: guest visibility and guards, empty dashboard, signup state, duplicates, multiple projects/volunteers, user isolation, removal, invalid IDs, POST-only changes and safe redirects.');
} finally {
    if (child) child.kill();
    for (const user of users) {
        await db.query("DELETE FROM app_session WHERE data->>'userId' = $1", [String(user.user_id)]);
        await db.query('DELETE FROM app_user WHERE user_id = $1', [user.user_id]);
    }
    if (organizationId) {
        await db.query('DELETE FROM service_project WHERE organization_id = $1', [organizationId]);
        await db.query('DELETE FROM organization WHERE organization_id = $1', [organizationId]);
    }
    await (db.end ? db.end() : db.close());
}
